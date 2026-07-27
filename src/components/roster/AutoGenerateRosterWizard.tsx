import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { rosterApi } from "@/utils/hrmApi";
import type {
    AutoGenerateResult,
    AutoGenerateRosterInput,
    InitialAssignment,
    RotationPhase,
    ShiftSlotConfig,
    ShiftType,
    SpecialDayOverride,
} from "@/types/roster";
import { CalendarDays, ChevronLeft, ChevronRight, Loader2, Sparkles, Users } from "lucide-react";

interface AutoGenerateRosterWizardProps {
    projectId: string;
    employees: Array<{ id: string; firstName: string; lastName: string }>;
    shifts: Array<{ id: string; name: string; startTime: string; endTime: string }>;
    onSuccess?: () => void;
}

const SHIFT_TYPES: { value: ShiftType; label: string }[] = [
    { value: "MORNING", label: "Morning (Day)" },
    { value: "AFTERNOON", label: "Afternoon" },
    { value: "EVENING", label: "Evening" },
    { value: "NIGHT", label: "Night" },
    { value: "GRAVEYARD", label: "Graveyard" },
];

const STEPS = [
    { id: 1, title: "Month & Staff" },
    { id: 2, title: "Shift Requirements" },
    { id: 3, title: "Rotation Rules" },
    { id: 4, title: "Initial Positions" },
    { id: 5, title: "Preview & Generate" },
];

const MONTHS = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
];

function inferShiftType(startTime: string): ShiftType {
    const hour = parseInt(startTime.split(":")[0] || "9", 10);
    if (hour >= 5 && hour < 12) return "MORNING";
    if (hour >= 12 && hour < 17) return "AFTERNOON";
    if (hour >= 17 && hour < 21) return "EVENING";
    if (hour >= 21 || hour < 2) return "NIGHT";
    return "GRAVEYARD";
}

export default function AutoGenerateRosterWizard({
    projectId,
    employees,
    shifts,
    onSuccess,
}: AutoGenerateRosterWizardProps) {
    const now = new Date();
    const [open, setOpen] = useState(false);
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [preview, setPreview] = useState<AutoGenerateResult | null>(null);

    const [month, setMonth] = useState(now.getMonth() + 1);
    const [year, setYear] = useState(now.getFullYear());
    const [shiftSlots, setShiftSlots] = useState<ShiftSlotConfig[]>(() =>
        shifts.map((s) => ({
            shiftId: s.id,
            shiftType: inferShiftType(s.startTime),
            defaultStaffCount: 2,
        })),
    );
    const [specialDays, setSpecialDays] = useState<SpecialDayOverride[]>([]);
    const [rotationCycle, setRotationCycle] = useState<RotationPhase[]>([
        { shiftType: "MORNING", daysOn: 2 },
        { shiftType: "NIGHT", daysOn: 3 },
    ]);
    const [restDaysAfterCycle, setRestDaysAfterCycle] = useState(1);
    const [respectLeaves, setRespectLeaves] = useState(true);
    const [initialAssignments, setInitialAssignments] = useState<InitialAssignment[]>([]);
    const [overwriteExisting, setOverwriteExisting] = useState(false);
    const [notes] = useState("Auto-generated monthly roster");

    const totalStaffNeeded = useMemo(
        () => shiftSlots.reduce((sum, s) => sum + s.defaultStaffCount, 0),
        [shiftSlots],
    );

    const buildPayload = (dryRun: boolean): AutoGenerateRosterInput => ({
        month,
        year,
        shiftSlots,
        specialDays,
        rotationRules: {
            cycle: rotationCycle,
            restDaysAfterCycle,
            respectApprovedLeaves: respectLeaves,
        },
        initialAssignments,
        employeeUserIds: employees.map((e) => e.id),
        dryRun,
        overwriteExisting,
        notes,
    });

    const handlePreview = async () => {
        setLoading(true);
        try {
            const res = await rosterApi.autoGenerate(projectId, buildPayload(true));
            setPreview(res.data.data);
            setStep(5);
        } catch (error: any) {
            toast.error(error?.response?.data?.message || "Failed to generate preview");
        } finally {
            setLoading(false);
        }
    };

    const handleGenerate = async () => {
        setLoading(true);
        try {
            const res = await rosterApi.autoGenerate(projectId, buildPayload(false));
            const result: AutoGenerateResult = res.data.data;
            toast.success(
                `Created ${result.saved?.success ?? 0} roster entries` +
                    (result.saved?.failed ? ` (${result.saved.failed} failed)` : ""),
            );
            setOpen(false);
            resetWizard();
            onSuccess?.();
        } catch (error: any) {
            toast.error(error?.response?.data?.message || "Failed to generate roster");
        } finally {
            setLoading(false);
        }
    };

    const resetWizard = () => {
        setStep(1);
        setPreview(null);
    };

    const addSpecialDay = () => {
        const date = `${year}-${String(month).padStart(2, "0")}-15`;
        setSpecialDays((prev) => [
            ...prev,
            {
                date,
                overrides: shiftSlots.map((s) => ({
                    shiftType: s.shiftType,
                    staffCount: Math.max(0, s.defaultStaffCount - 1),
                })),
            },
        ]);
    };

    const addRotationPhase = () => {
        setRotationCycle((prev) => [...prev, { shiftType: "MORNING", daysOn: 2 }]);
    };

    const initInitialAssignments = () => {
        setInitialAssignments(
            employees.map((emp, i) => ({
                userId: emp.id,
                shiftType: rotationCycle[i % rotationCycle.length]?.shiftType || "MORNING",
                daysRemaining: rotationCycle[i % rotationCycle.length]?.daysOn || 2,
            })),
        );
    };

    const employeeName = (userId: string) => {
        const emp = employees.find((e) => e.id === userId);
        return emp ? `${emp.firstName} ${emp.lastName}` : userId;
    };

    const shiftName = (shiftId: string) => shifts.find((s) => s.id === shiftId)?.name || shiftId;

    return (
        <Dialog
            open={open}
            onOpenChange={(v) => {
                setOpen(v);
                if (!v) resetWizard();
            }}
        >
            <DialogTrigger asChild>
                <Button>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Auto-Generate Month
                </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[92vh] max-w-4xl overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Automated Monthly Roster</DialogTitle>
                </DialogHeader>

                <div className="mb-4 flex flex-wrap gap-2">
                    {STEPS.map((s) => (
                        <Badge
                            key={s.id}
                            variant={
                                step === s.id ? "default" : step > s.id ? "secondary" : "outline"
                            }
                        >
                            {s.id}. {s.title}
                        </Badge>
                    ))}
                </div>

                {step === 1 && (
                    <div className="space-y-4">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-lg">
                                    <CalendarDays className="h-5 w-5" />
                                    Select Month
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <Label>Month</Label>
                                    <Select
                                        value={String(month)}
                                        onValueChange={(v) => setMonth(parseInt(v, 10))}
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {MONTHS.map((m, i) => (
                                                <SelectItem key={m} value={String(i + 1)}>
                                                    {m}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div>
                                    <Label>Year</Label>
                                    <Input
                                        type="number"
                                        min={2020}
                                        max={2100}
                                        value={year}
                                        onChange={(e) =>
                                            setYear(parseInt(e.target.value, 10) || year)
                                        }
                                    />
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-lg">
                                    <Users className="h-5 w-5" />
                                    Available Staff
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="grid gap-3 sm:grid-cols-3">
                                    <div className="rounded-lg border p-3 text-center">
                                        <p className="text-2xl font-bold">{employees.length}</p>
                                        <p className="text-sm text-muted-foreground">
                                            Total Employees
                                        </p>
                                    </div>
                                    <div className="rounded-lg border p-3 text-center">
                                        <p className="text-2xl font-bold">{totalStaffNeeded}</p>
                                        <p className="text-sm text-muted-foreground">
                                            Staff Needed / Day
                                        </p>
                                    </div>
                                    <div className="rounded-lg border p-3 text-center">
                                        <p
                                            className={`text-2xl font-bold ${employees.length < totalStaffNeeded ? "text-destructive" : "text-green-600"}`}
                                        >
                                            {employees.length - totalStaffNeeded >= 0 ? "+" : ""}
                                            {employees.length - totalStaffNeeded}
                                        </p>
                                        <p className="text-sm text-muted-foreground">
                                            Surplus / Shortfall
                                        </p>
                                    </div>
                                </div>
                                {employees.length < totalStaffNeeded && (
                                    <p className="mt-3 text-sm text-destructive">
                                        Warning: fewer employees than daily requirement. Some shifts
                                        may have gaps.
                                    </p>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                )}

                {step === 2 && (
                    <div className="space-y-4">
                        <p className="text-sm text-muted-foreground">
                            Set how many staff are needed in each shift on a typical day. Add
                            special days for dates that need different staffing (e.g. 15 May — fewer
                            night staff).
                        </p>

                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Shift</TableHead>
                                    <TableHead>Shift Type</TableHead>
                                    <TableHead>Staff / Day</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {shiftSlots.map((slot, idx) => (
                                    <TableRow key={slot.shiftId}>
                                        <TableCell>{shiftName(slot.shiftId)}</TableCell>
                                        <TableCell>
                                            <Select
                                                value={slot.shiftType}
                                                onValueChange={(v) =>
                                                    setShiftSlots((prev) =>
                                                        prev.map((s, i) =>
                                                            i === idx
                                                                ? {
                                                                      ...s,
                                                                      shiftType: v as ShiftType,
                                                                  }
                                                                : s,
                                                        ),
                                                    )
                                                }
                                            >
                                                <SelectTrigger className="w-36">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {SHIFT_TYPES.map((t) => (
                                                        <SelectItem key={t.value} value={t.value}>
                                                            {t.label}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </TableCell>
                                        <TableCell>
                                            <Input
                                                type="number"
                                                min={0}
                                                className="w-20"
                                                value={slot.defaultStaffCount}
                                                onChange={(e) =>
                                                    setShiftSlots((prev) =>
                                                        prev.map((s, i) =>
                                                            i === idx
                                                                ? {
                                                                      ...s,
                                                                      defaultStaffCount:
                                                                          parseInt(
                                                                              e.target.value,
                                                                              10,
                                                                          ) || 0,
                                                                  }
                                                                : s,
                                                        ),
                                                    )
                                                }
                                            />
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>

                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <Label>Special Day Overrides</Label>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={addSpecialDay}
                                >
                                    Add Special Day
                                </Button>
                            </div>
                            {specialDays.map((sd, sdIdx) => (
                                <Card key={sdIdx}>
                                    <CardContent className="space-y-3 pt-4">
                                        <div>
                                            <Label>Date</Label>
                                            <Input
                                                type="date"
                                                value={sd.date}
                                                onChange={(e) =>
                                                    setSpecialDays((prev) =>
                                                        prev.map((d, i) =>
                                                            i === sdIdx
                                                                ? { ...d, date: e.target.value }
                                                                : d,
                                                        ),
                                                    )
                                                }
                                            />
                                        </div>
                                        <div className="grid gap-2 sm:grid-cols-2">
                                            {sd.overrides.map((o, oIdx) => (
                                                <div
                                                    key={o.shiftType}
                                                    className="flex items-center gap-2"
                                                >
                                                    <span className="w-24 text-sm">
                                                        {o.shiftType}
                                                    </span>
                                                    <Input
                                                        type="number"
                                                        min={0}
                                                        className="w-20"
                                                        value={o.staffCount}
                                                        onChange={(e) =>
                                                            setSpecialDays((prev) =>
                                                                prev.map((d, i) =>
                                                                    i === sdIdx
                                                                        ? {
                                                                              ...d,
                                                                              overrides:
                                                                                  d.overrides.map(
                                                                                      (ov, j) =>
                                                                                          j === oIdx
                                                                                              ? {
                                                                                                    ...ov,
                                                                                                    staffCount:
                                                                                                        parseInt(
                                                                                                            e
                                                                                                                .target
                                                                                                                .value,
                                                                                                            10,
                                                                                                        ) ||
                                                                                                        0,
                                                                                                }
                                                                                              : ov,
                                                                                  ),
                                                                          }
                                                                        : d,
                                                                ),
                                                            )
                                                        }
                                                    />
                                                </div>
                                            ))}
                                        </div>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={() =>
                                                setSpecialDays((prev) =>
                                                    prev.filter((_, i) => i !== sdIdx),
                                                )
                                            }
                                        >
                                            Remove
                                        </Button>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    </div>
                )}

                {step === 3 && (
                    <div className="space-y-4">
                        <p className="text-sm text-muted-foreground">
                            Define how shifts rotate. Example: 2 days on day shift, then 3 days on
                            night shift, then rest. Approved leaves are skipped when enabled.
                        </p>

                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Order</TableHead>
                                    <TableHead>Shift Type</TableHead>
                                    <TableHead>Days On Shift</TableHead>
                                    <TableHead />
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {rotationCycle.map((phase, idx) => (
                                    <TableRow key={idx}>
                                        <TableCell>{idx + 1}</TableCell>
                                        <TableCell>
                                            <Select
                                                value={phase.shiftType}
                                                onValueChange={(v) =>
                                                    setRotationCycle((prev) =>
                                                        prev.map((p, i) =>
                                                            i === idx
                                                                ? {
                                                                      ...p,
                                                                      shiftType: v as ShiftType,
                                                                  }
                                                                : p,
                                                        ),
                                                    )
                                                }
                                            >
                                                <SelectTrigger className="w-36">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {SHIFT_TYPES.map((t) => (
                                                        <SelectItem key={t.value} value={t.value}>
                                                            {t.label}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </TableCell>
                                        <TableCell>
                                            <Input
                                                type="number"
                                                min={1}
                                                className="w-20"
                                                value={phase.daysOn}
                                                onChange={(e) =>
                                                    setRotationCycle((prev) =>
                                                        prev.map((p, i) =>
                                                            i === idx
                                                                ? {
                                                                      ...p,
                                                                      daysOn:
                                                                          parseInt(
                                                                              e.target.value,
                                                                              10,
                                                                          ) || 1,
                                                                  }
                                                                : p,
                                                        ),
                                                    )
                                                }
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                disabled={rotationCycle.length <= 1}
                                                onClick={() =>
                                                    setRotationCycle((prev) =>
                                                        prev.filter((_, i) => i !== idx),
                                                    )
                                                }
                                            >
                                                Remove
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>

                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={addRotationPhase}
                        >
                            Add Rotation Phase
                        </Button>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <Label>Rest Days After Full Cycle</Label>
                                <Input
                                    type="number"
                                    min={0}
                                    value={restDaysAfterCycle}
                                    onChange={(e) =>
                                        setRestDaysAfterCycle(parseInt(e.target.value, 10) || 0)
                                    }
                                />
                            </div>
                            <div className="flex items-end gap-2 pb-2">
                                <Checkbox
                                    id="respectLeaves"
                                    checked={respectLeaves}
                                    onCheckedChange={(v) => setRespectLeaves(!!v)}
                                />
                                <Label htmlFor="respectLeaves" className="cursor-pointer">
                                    Skip staff on approved leave
                                </Label>
                            </div>
                        </div>
                    </div>
                )}

                {step === 4 && (
                    <div className="space-y-4">
                        <p className="text-sm text-muted-foreground">
                            Set each employee&apos;s current shift and days remaining at the start
                            of {MONTHS[month - 1]} {year}. Use this when continuing from a previous
                            month&apos;s rotation.
                        </p>

                        <div className="flex gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={initInitialAssignments}
                            >
                                Auto-fill from rotation cycle
                            </Button>
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setInitialAssignments([])}
                            >
                                Clear all
                            </Button>
                        </div>

                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Employee</TableHead>
                                    <TableHead>Current Shift</TableHead>
                                    <TableHead>Days Remaining</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {employees.map((emp) => {
                                    const assignment = initialAssignments.find(
                                        (a) => a.userId === emp.id,
                                    );
                                    return (
                                        <TableRow key={emp.id}>
                                            <TableCell>
                                                {emp.firstName} {emp.lastName}
                                            </TableCell>
                                            <TableCell>
                                                <Select
                                                    value={assignment?.shiftType || ""}
                                                    onValueChange={(v) => {
                                                        const daysOn =
                                                            rotationCycle.find(
                                                                (p) => p.shiftType === v,
                                                            )?.daysOn || 2;
                                                        setInitialAssignments((prev) => {
                                                            const existing = prev.find(
                                                                (a) => a.userId === emp.id,
                                                            );
                                                            if (existing) {
                                                                return prev.map((a) =>
                                                                    a.userId === emp.id
                                                                        ? {
                                                                              ...a,
                                                                              shiftType:
                                                                                  v as ShiftType,
                                                                              daysRemaining: daysOn,
                                                                          }
                                                                        : a,
                                                                );
                                                            }
                                                            return [
                                                                ...prev,
                                                                {
                                                                    userId: emp.id,
                                                                    shiftType: v as ShiftType,
                                                                    daysRemaining: daysOn,
                                                                },
                                                            ];
                                                        });
                                                    }}
                                                >
                                                    <SelectTrigger className="w-36">
                                                        <SelectValue placeholder="Not set" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {SHIFT_TYPES.map((t) => (
                                                            <SelectItem
                                                                key={t.value}
                                                                value={t.value}
                                                            >
                                                                {t.label}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </TableCell>
                                            <TableCell>
                                                <Input
                                                    type="number"
                                                    min={0}
                                                    className="w-20"
                                                    value={assignment?.daysRemaining ?? ""}
                                                    placeholder="—"
                                                    onChange={(e) => {
                                                        const val = parseInt(e.target.value, 10);
                                                        if (isNaN(val) || !assignment) return;
                                                        setInitialAssignments((prev) =>
                                                            prev.map((a) =>
                                                                a.userId === emp.id
                                                                    ? { ...a, daysRemaining: val }
                                                                    : a,
                                                            ),
                                                        );
                                                    }}
                                                />
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    </div>
                )}

                {step === 5 && preview && (
                    <div className="space-y-4">
                        <div className="grid gap-3 sm:grid-cols-4">
                            <div className="rounded-lg border p-3 text-center">
                                <p className="text-xl font-bold">{preview.availableStaffCount}</p>
                                <p className="text-xs text-muted-foreground">Available Staff</p>
                            </div>
                            <div className="rounded-lg border p-3 text-center">
                                <p className="text-xl font-bold">{preview.assignments.length}</p>
                                <p className="text-xs text-muted-foreground">Assignments</p>
                            </div>
                            <div className="rounded-lg border p-3 text-center">
                                <p className="text-xl font-bold text-destructive">
                                    {preview.gaps.length}
                                </p>
                                <p className="text-xs text-muted-foreground">Gap Days</p>
                            </div>
                            <div className="rounded-lg border p-3 text-center">
                                <p className="text-xl font-bold">{preview.onLeaveCount}</p>
                                <p className="text-xs text-muted-foreground">On Leave</p>
                            </div>
                        </div>

                        {preview.warnings.length > 0 && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-sm">Warnings</CardTitle>
                                </CardHeader>
                                <CardContent className="max-h-32 overflow-y-auto text-sm text-muted-foreground">
                                    {preview.warnings.slice(0, 20).map((w, i) => (
                                        <p key={i}>• {w}</p>
                                    ))}
                                    {preview.warnings.length > 20 && (
                                        <p>… and {preview.warnings.length - 20} more</p>
                                    )}
                                </CardContent>
                            </Card>
                        )}

                        <div className="flex items-center gap-2">
                            <Checkbox
                                id="overwrite"
                                checked={overwriteExisting}
                                onCheckedChange={(v) => setOverwriteExisting(!!v)}
                            />
                            <Label htmlFor="overwrite" className="cursor-pointer">
                                Overwrite existing roster entries for this month
                            </Label>
                        </div>

                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Date</TableHead>
                                    {shiftSlots.map((s) => (
                                        <TableHead key={s.shiftId}>{s.shiftType}</TableHead>
                                    ))}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {preview.dailySummary.slice(0, 10).map((day) => (
                                    <TableRow key={day.date}>
                                        <TableCell>{day.date}</TableCell>
                                        {shiftSlots.map((slot) => {
                                            const shift = day.shifts.find(
                                                (s) => s.shiftType === slot.shiftType,
                                            );
                                            return (
                                                <TableCell key={slot.shiftId}>
                                                    {shift ? (
                                                        <span
                                                            className={
                                                                shift.gap > 0
                                                                    ? "text-destructive"
                                                                    : ""
                                                            }
                                                        >
                                                            {shift.assigned}/{shift.required}
                                                        </span>
                                                    ) : (
                                                        "—"
                                                    )}
                                                </TableCell>
                                            );
                                        })}
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                        {preview.dailySummary.length > 10 && (
                            <p className="text-xs text-muted-foreground">
                                Showing first 10 of {preview.dailySummary.length} days
                            </p>
                        )}

                        <details className="text-sm">
                            <summary className="cursor-pointer font-medium">
                                Sample assignments ({Math.min(15, preview.assignments.length)}{" "}
                                shown)
                            </summary>
                            <div className="mt-2 max-h-40 overflow-y-auto">
                                {preview.assignments.slice(0, 15).map((a, i) => (
                                    <p key={i} className="text-muted-foreground">
                                        {a.date} — {employeeName(a.userId)} → {a.shiftType}
                                    </p>
                                ))}
                            </div>
                        </details>
                    </div>
                )}

                <div className="flex justify-between border-t pt-4">
                    <Button
                        type="button"
                        variant="outline"
                        disabled={step === 1 || loading}
                        onClick={() => setStep((s) => s - 1)}
                    >
                        <ChevronLeft className="mr-1 h-4 w-4" />
                        Back
                    </Button>

                    <div className="flex gap-2">
                        {step < 4 && (
                            <Button type="button" onClick={() => setStep((s) => s + 1)}>
                                Next
                                <ChevronRight className="ml-1 h-4 w-4" />
                            </Button>
                        )}
                        {step === 4 && (
                            <Button type="button" onClick={handlePreview} disabled={loading}>
                                {loading ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Previewing…
                                    </>
                                ) : (
                                    "Preview Roster"
                                )}
                            </Button>
                        )}
                        {step === 5 && (
                            <Button type="button" onClick={handleGenerate} disabled={loading}>
                                {loading ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Generating…
                                    </>
                                ) : (
                                    "Generate & Fill Calendar"
                                )}
                            </Button>
                        )}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
