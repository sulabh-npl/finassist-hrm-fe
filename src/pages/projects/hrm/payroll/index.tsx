import { useEffect, useMemo, useState } from "react";
import { useParams } from "@/pages/projects/hrm/router";
import { createPortal } from "react-dom";
import NepaliDate from "nepali-date-converter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/providers/auth-provider";
import { useHrmAccess } from "@/providers/hrm-access-provider";
import { employeesApi, payrollApi } from "@/utils/hrmApi";
import { convertBsToAd } from "@/utils/bs-ad-conversion";
import { Loader2 } from "lucide-react";
import { getAccounts } from "../../accounting/account/api";
import type { Account } from "@/types/account";

type EmployeeOption = {
  id: string;
  name: string;
  userId: string;
};

type PayrollRecord = {
  id: string;
  employeeId: string;
  employeeName: string;
  bsYear: number;
  bsMonth: number;
  wageType: "HOURLY" | "DAILY" | "MONTHLY";
  wageRate: number | string;
  workUnits: number | string;
  baseAmount: number | string;
  totalAmount: number | string;
  status: "DRAFT" | "GENERATED" | "VERIFIED" | "PAID";
  paidOn?: string;
  paidAmount?: number | string;
  paidFromAccountId?: string | null;
  paidJournalEntryId?: string | null;
  adjustments: { title: string; amount: number }[];
  incentiveAmount?: number | string;
  incentiveDetails?: {
    incentiveId: string;
    threshold: number;
    incentiveAmount: number;
    description?: string | null;
  }[];
  generatedAt?: string;
};

const STATUS_BADGE: Record<PayrollRecord["status"], string> = {
  DRAFT: "bg-gray-100 text-gray-700",
  GENERATED: "bg-blue-100 text-blue-700",
  VERIFIED: "bg-amber-100 text-amber-700",
  PAID: "bg-emerald-100 text-emerald-700",
};

export default function PayrollPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const { isAdmin: isOwner } = useHrmAccess();
  const { access } = useAuth();
  const { toast } = useToast();

  const nowBs = useMemo(() => new NepaliDate(new Date()).getBS(), []);

  const [bsYear, setBsYear] = useState(nowBs.year);
  const [bsMonth, setBsMonth] = useState(nowBs.month + 1);
  const [employeeId, setEmployeeId] = useState("");
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [records, setRecords] = useState<PayrollRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [computing, setComputing] = useState(false);
  const [computingAll, setComputingAll] = useState(false);

  const [breakdownRecord, setBreakdownRecord] = useState<PayrollRecord | null>(
    null,
  );
  const [breakdownSaving, setBreakdownSaving] = useState(false);
  const [payslipRecord, setPayslipRecord] = useState<PayrollRecord | null>(
    null,
  );

  const [adjTitle, setAdjTitle] = useState("");
  const [adjAmount, setAdjAmount] = useState("");

  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [verifyingAll, setVerifyingAll] = useState(false);

  const [releaseModalOpen, setReleaseModalOpen] = useState(false);
  const [releaseAccounts, setReleaseAccounts] = useState<Account[]>([]);
  const [releaseAccountId, setReleaseAccountId] = useState("");
  const [releaseLoading, setReleaseLoading] = useState(false);
  const [releasing, setReleasing] = useState(false);
  const [releaseError, setReleaseError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  const currentOrgAccess = access?.find((org) => org.organizationId === orgId);
  const isAdmin =
    currentOrgAccess?.accessLevel === "ADMIN" ||
    currentOrgAccess?.accessLevel === "OWNER" ||
    isOwner;

  const numeric = (value: number | string | undefined | null) =>
    Number(value || 0);

  const formatDate = (iso?: string | null) => {
    if (!iso) return "-";
    try {
      return new Date(iso).toLocaleDateString();
    } catch {
      return String(iso);
    }
  };

  const formatDateTime = (iso?: string | null) => {
    if (!iso) return "-";
    try {
      return new Date(iso).toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      });
    } catch {
      return String(iso);
    }
  };

  const handleAdjAmountChange = (value: string) => {
    // allow empty and a single leading dash while typing
    if (value === "" || value === "-") {
      setAdjAmount(value);
      return;
    }

    // allow optional leading -, digits, optional single decimal point and fractional digits
    const valid = /^-?\d*(?:\.\d*)?$/.test(value);
    if (valid) setAdjAmount(value);
  };

  const generatedCount = useMemo(
    () => records.filter((record) => record.status === "GENERATED").length,
    [records],
  );

  const verifiedRecords = useMemo(
    () => records.filter((record) => record.status === "VERIFIED"),
    [records],
  );

  const verifiedTotal = useMemo(
    () =>
      verifiedRecords.reduce((sum, record) => sum + numeric(record.totalAmount), 0),
    [verifiedRecords],
  );

  const totalAmount = useMemo(
    () => records.reduce((sum, record) => sum + numeric(record.totalAmount), 0),
    [records],
  );

  const paidAmount = useMemo(
    () => records.reduce((sum, record) => sum + numeric(record.paidAmount), 0),
    [records],
  );

  const toBePaidAmount = Math.max(totalAmount - paidAmount, 0);

  const fetchEmployees = async () => {
    if (!orgId || !isAdmin) return;

    try {
      const maxLimit = 100;
      let page = 1;
      let pages = 1;
      const allEmployees: EmployeeOption[] = [];

      while (page <= pages) {
        const response = await employeesApi.list(orgId, page, maxLimit);
        const rows = (response.data.data || []) as EmployeeOption[];
        allEmployees.push(...rows);
        pages = Number(response.data.pagination?.pages || 1);
        page += 1;
      }

      setEmployees(allEmployees);
      if (!employeeId && allEmployees.length) {
        setEmployeeId(allEmployees[0].id);
      }
    } catch {
      // Ignore; list may be admin-only.
    }
  };

  const fetchRecords = async () => {
    if (!orgId) return;
    try {
      setLoading(true);
      const response = await payrollApi.list(orgId, {
        bsYear,
        bsMonth,
        employeeId: employeeId || undefined,
      });
      const rows = response.data.data || [];
      setRecords(rows);
      return rows;
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to fetch payroll",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, [orgId, isAdmin]);

  useEffect(() => {
    fetchRecords();
  }, [orgId, bsYear, bsMonth, employeeId]);

  useEffect(() => {
    if (!orgId || !isAdmin) return;
    syncPaymentStatus(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId, bsYear, bsMonth, isAdmin]);

  const getMonthBoundary = (year: number, month: number) => {
    const start = convertBsToAd(year, month, 1);
    const nextBsYear = month === 12 ? year + 1 : year;
    const nextBsMonth = month === 12 ? 1 : month + 1;
    const nextStart = convertBsToAd(nextBsYear, nextBsMonth, 1);

    const endDate = new Date(
      nextStart.year,
      nextStart.month - 1,
      nextStart.day,
    );
    endDate.setDate(endDate.getDate() - 1);

    return {
      monthStartAd: `${start.year}-${String(start.month).padStart(2, "0")}-${String(start.day).padStart(2, "0")}`,
      monthEndAd: `${endDate.getFullYear()}-${String(endDate.getMonth() + 1).padStart(2, "0")}-${String(endDate.getDate()).padStart(2, "0")}`,
    };
  };

  const computePayroll = async (targetEmployeeId: string) => {
    if (!orgId || !targetEmployeeId) return;

    try {
      const { monthStartAd, monthEndAd } = getMonthBoundary(bsYear, bsMonth);

      await payrollApi.compute(orgId, {
        employeeId: targetEmployeeId,
        bsYear,
        bsMonth,
        monthStartAd,
        monthEndAd,
      });
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || "Failed to compute payroll",
      );
    }
  };

  const handleComputeSelected = async () => {
    if (!employeeId) {
      toast({
        title: "Error",
        description: "Select employee first",
        variant: "destructive",
      });
      return;
    }

    try {
      setComputing(true);
      await computePayroll(employeeId);
      toast({ title: "Success", description: "Payroll computed" });
      await fetchRecords();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setComputing(false);
    }
  };

  const handleComputeAll = async () => {
    if (!orgId || !employees.length) return;

    try {
      setComputingAll(true);
      const results = await Promise.allSettled(
        employees.map((employee) => computePayroll(employee.id)),
      );
      const successCount = results.filter(
        (result) => result.status === "fulfilled",
      ).length;
      const failedCount = results.length - successCount;

      toast({
        title: "Payroll Compute Completed",
        description: `Success: ${successCount}, Failed: ${failedCount}`,
      });
      await fetchRecords();
    } finally {
      setComputingAll(false);
    }
  };

  const addAdjustment = async (record: PayrollRecord) => {
    if (!orgId || !adjTitle) return;

    const parsedAmount = Number(adjAmount.trim());
    if (Number.isNaN(parsedAmount)) {
      toast({
        title: "Invalid amount",
        description: "Please enter a valid number for amount",
        variant: "destructive",
      });
      return;
    }

    try {
      setBreakdownSaving(true);
      const nextAdjustments = [
        ...(record.adjustments || []),
        { title: adjTitle, amount: parsedAmount },
      ];
      await payrollApi.setAdjustments(orgId, record.id, nextAdjustments);
      // update modal immediately with optimistic local change
      const localUpdated = {
        ...record,
        adjustments: nextAdjustments,
      } as PayrollRecord;
      setBreakdownRecord(localUpdated);
      setRecords((prev) =>
        prev.map((r) =>
          r.id === record.id
            ? { ...(r as any), adjustments: nextAdjustments }
            : r,
        ),
      );

      // Recompute payroll so total/base values stay accurate after adjustment changes.
      await computePayroll(record.employeeId);

      setAdjTitle("");
      setAdjAmount("");
      const rows = await fetchRecords();
      const updated = rows?.find((item: any) => item.id === record.id);
      if (updated) setBreakdownRecord(updated);
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.response?.data?.message || "Failed to set adjustments",
        variant: "destructive",
      });
    } finally {
      setBreakdownSaving(false);
    }
  };

  const removeAdjustment = async (record: PayrollRecord, index: number) => {
    if (!orgId) return;

    try {
      setBreakdownSaving(true);
      const nextAdjustments = (record.adjustments || []).filter(
        (_, i) => i !== index,
      );
      await payrollApi.setAdjustments(orgId, record.id, nextAdjustments);

      // optimistically update modal and records
      const localUpdated = {
        ...record,
        adjustments: nextAdjustments,
      } as PayrollRecord;
      setBreakdownRecord(localUpdated);
      setRecords((prev) =>
        prev.map((r) =>
          r.id === record.id
            ? { ...(r as any), adjustments: nextAdjustments }
            : r,
        ),
      );

      const rows = await fetchRecords();
      const updated = rows?.find((item: any) => item.id === record.id);
      if (updated) setBreakdownRecord(updated);
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.response?.data?.message || "Failed to update breakdown",
        variant: "destructive",
      });
    } finally {
      setBreakdownSaving(false);
    }
  };

  const generate = async (id: string) => {
    if (!orgId) return;
    try {
      await payrollApi.generate(orgId, id);
      await fetchRecords();
      toast({
        title: "Payslip generated",
        description: "Payroll is now locked for this row",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.response?.data?.message || "Failed to generate payslip",
        variant: "destructive",
      });
    }
  };

  const verify = async (record: PayrollRecord) => {
    if (!orgId) return;
    try {
      setVerifyingId(record.id);
      await payrollApi.verify(orgId, record.id);
      await fetchRecords();
      toast({ title: "Verified", description: `${record.employeeName}'s payroll is verified` });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to verify payroll",
        variant: "destructive",
      });
    } finally {
      setVerifyingId(null);
    }
  };

  const verifyAll = async () => {
    if (!orgId) return;
    try {
      setVerifyingAll(true);
      const response = await payrollApi.verifyAll(orgId, { bsYear, bsMonth });
      await fetchRecords();
      toast({
        title: "Verified",
        description: `${response.data.data.count} payslip(s) verified`,
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to verify payroll",
        variant: "destructive",
      });
    } finally {
      setVerifyingAll(false);
    }
  };

  const openReleaseModal = async () => {
    if (!orgId) return;
    setReleaseError(null);
    setReleaseModalOpen(true);
    try {
      setReleaseLoading(true);
      const accounts = await getAccounts(orgId, { isCashAccount: true });
      setReleaseAccounts(accounts);
      setReleaseAccountId(accounts[0]?.id || "");
    } catch (error: any) {
      setReleaseError(
        error.response?.data?.message || "Failed to load cash/bank accounts",
      );
    } finally {
      setReleaseLoading(false);
    }
  };

  const confirmRelease = async () => {
    if (!orgId || !releaseAccountId) return;

    setReleaseError(null);
    try {
      setReleasing(true);

      // Account selection, the "Salaries and Wages" expense posting, and the
      // insufficient-funds check all happen server-side in HRM, which calls
      // main backend's existing income-expense payment API (already validated there).
      await payrollApi.release(orgId, {
        bsYear,
        bsMonth,
        accountId: releaseAccountId,
      });

      setReleaseModalOpen(false);
      await fetchRecords();
      toast({ title: "Success", description: "Payroll released and paid" });
    } catch (error: any) {
      setReleaseError(
        error.response?.data?.message || "Failed to release payroll",
      );
    } finally {
      setReleasing(false);
    }
  };

  const syncPaymentStatus = async (showToast: boolean) => {
    if (!orgId) return;
    try {
      setSyncing(true);
      const response = await payrollApi.syncPaymentStatus(orgId, { bsYear, bsMonth });
      const synced = response.data.data?.synced || 0;
      if (synced > 0) {
        await fetchRecords();
        if (showToast) {
          toast({
            title: "Synced",
            description: `${synced} payroll record(s) were already paid in the main system.`,
          });
        }
      }
    } catch {
      // Best-effort background sync; surface nothing on failure.
    } finally {
      setSyncing(false);
    }
  };

  const shiftMonth = (delta: -1 | 1) => {
    setBsMonth((prev) => {
      const next = prev + delta;
      if (next <= 0) {
        setBsYear((y) => y - 1);
        return 12;
      }
      if (next > 12) {
        setBsYear((y) => y + 1);
        return 1;
      }
      return next;
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Payroll / Payslip</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Payroll is based on Nepali month and locks once payslip is generated.
        </p>
      </div>

      <div className="border rounded-lg p-4 bg-white space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => shiftMonth(-1)}>
            Previous Month
          </Button>
          <div className="px-4 py-2 border rounded-md text-sm font-medium">
            BS {bsYear} / {String(bsMonth).padStart(2, "0")}
          </div>
          <Button variant="outline" onClick={() => shiftMonth(1)}>
            Next Month
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
          <div className="border rounded-md p-3">
            <p className="text-xs text-muted-foreground">Payslip Generated</p>
            <p className="text-xl font-semibold">
              {generatedCount}/{records.length || 0}
            </p>
          </div>
          <div className="border rounded-md p-3">
            <p className="text-xs text-muted-foreground">Paid Amount (x)</p>
            <p className="text-xl font-semibold">₹{paidAmount.toFixed(2)}</p>
          </div>
          <div className="border rounded-md p-3">
            <p className="text-xs text-muted-foreground">To Be Paid (y)</p>
            <p className="text-xl font-semibold">
              ₹{toBePaidAmount.toFixed(2)}
            </p>
          </div>
          <div className="border rounded-md p-3">
            <p className="text-xs text-muted-foreground">Total Amount (z)</p>
            <p className="text-xl font-semibold">₹{totalAmount.toFixed(2)}</p>
          </div>
        </div>

        {isAdmin && (
          <div className="flex flex-wrap items-center gap-2 border rounded-md p-3 bg-amber-50/50">
            <div className="text-sm">
              <span className="font-semibold">{verifiedRecords.length}</span>{" "}
              verified payslip(s) ready to release
              {verifiedRecords.length > 0 && (
                <span className="text-muted-foreground">
                  {" "}
                  (₹{verifiedTotal.toFixed(2)})
                </span>
              )}
              {syncing && (
                <span className="ml-2 inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Loader2 className="w-3 h-3 animate-spin" /> syncing payment status...
                </span>
              )}
            </div>
            <div className="flex-1" />
            <Button
              variant="outline"
              onClick={verifyAll}
              disabled={verifyingAll || generatedCount === 0}
            >
              {verifyingAll ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Verifying All
                </>
              ) : (
                `Verify All (${generatedCount})`
              )}
            </Button>
            <Button
              onClick={openReleaseModal}
              disabled={verifiedRecords.length === 0}
            >
              Release Payroll
            </Button>
          </div>
        )}

        {isAdmin && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
            <select
              className="border rounded-md px-3 py-2"
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
            >
              <option value="">Select employee</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name}
                </option>
              ))}
            </select>
            <Button
              onClick={handleComputeSelected}
              disabled={computing || !employeeId}
            >
              {computing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Computing
                </>
              ) : (
                "Compute Selected"
              )}
            </Button>
            <Button
              variant="outline"
              onClick={handleComputeAll}
              disabled={computingAll || !employees.length}
            >
              {computingAll ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Computing All
                </>
              ) : (
                "Compute All Employees"
              )}
            </Button>
            <div className="text-xs text-muted-foreground flex items-center px-2">
              Reward/Punish adjustments are available in each row.
            </div>
          </div>
        )}
      </div>

      <div className="border rounded-lg bg-white overflow-hidden">
        <div className="px-4 py-3 border-b font-semibold">Payroll Records</div>
        {loading ? (
          <div className="p-6 text-sm text-muted-foreground">Loading...</div>
        ) : records.length === 0 ? (
          <div className="p-6 text-sm text-muted-foreground">
            No payroll records found for this month
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-3 py-2 text-left">S.N.</th>
                  <th className="px-3 py-2 text-left">Employee</th>
                  <th className="px-3 py-2 text-left">Amount</th>
                  <th className="px-3 py-2 text-left">Status</th>
                  <th className="px-3 py-2 text-left">Paid On</th>
                  <th className="px-3 py-2 text-left">Payslip</th>
                  <th className="px-3 py-2 text-left">Action</th>
                </tr>
              </thead>
              <tbody>
                {records.map((record, index) => (
                  <tr key={record.id} className="border-b">
                    <td className="px-3 py-2">{index + 1}</td>
                    <td className="px-3 py-2">
                      <p className="font-medium">{record.employeeName}</p>
                      <p className="text-xs text-muted-foreground">
                        {record.wageType} | Units{" "}
                        {numeric(record.workUnits).toFixed(2)}
                      </p>
                    </td>
                    <td className="px-3 py-2">
                      <p className="font-semibold">
                        ₹{numeric(record.totalAmount).toFixed(2)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Base ₹{numeric(record.baseAmount).toFixed(2)}
                      </p>
                      {numeric(record.incentiveAmount) > 0 && (
                        <p className="text-xs text-emerald-600">
                          Incentive +₹
                          {numeric(record.incentiveAmount).toFixed(2)}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${STATUS_BADGE[record.status]}`}
                      >
                        {record.status}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      {record.paidOn ? (
                        formatDate(record.paidOn)
                      ) : record.status === "VERIFIED" ? (
                        <span className="text-xs text-muted-foreground">
                          Ready to release
                        </span>
                      ) : (
                        "-"
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setPayslipRecord(record)}
                        >
                          View
                        </Button>
                        {isAdmin && record.status === "DRAFT" && (
                          <Button size="sm" onClick={() => generate(record.id)}>
                            Generate
                          </Button>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      {isAdmin ? (
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setBreakdownRecord(record)}
                            disabled={record.status !== "DRAFT"}
                          >
                            Reward / Punish
                          </Button>
                          {record.status === "GENERATED" && (
                            <Button
                              size="sm"
                              onClick={() => verify(record)}
                              disabled={verifyingId === record.id}
                            >
                              {verifyingId === record.id ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                "Verify"
                              )}
                            </Button>
                          )}
                        </div>
                      ) : (
                        "-"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {typeof document !== "undefined" && breakdownRecord
        ? createPortal(
            <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4 overflow-auto">
              <div className="w-full max-w-lg bg-white rounded-lg border shadow-xl max-h-[90vh] overflow-auto">
                <div className="px-4 py-3 border-b flex items-center justify-between">
                  <div>
                    <h2 className="font-semibold">Reward / Punish Breakdown</h2>
                    <p className="text-xs text-muted-foreground">
                      {breakdownRecord.employeeName}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setBreakdownRecord(null)}
                  >
                    Close
                  </Button>
                </div>

                <div className="p-4 space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    <Input
                      value={adjTitle}
                      onChange={(e) => setAdjTitle(e.target.value)}
                      placeholder="Title"
                    />
                    <Input
                      inputMode="decimal"
                      value={adjAmount}
                      onChange={(e) => handleAdjAmountChange(e.target.value)}
                      placeholder="Amount"
                    />
                    <Button
                      disabled={breakdownSaving}
                      onClick={() => addAdjustment(breakdownRecord)}
                    >
                      Add Item
                    </Button>
                  </div>

                  {(breakdownRecord.adjustments || []).length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No breakdown items yet.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-auto">
                      {(breakdownRecord.adjustments || []).map((item, idx) => (
                        <div
                          key={`${item.title}-${idx}`}
                          className="flex items-center justify-between border rounded-md px-3 py-2"
                        >
                          <div>
                            <p className="text-sm font-medium">{item.title}</p>
                            <p className="text-xs text-muted-foreground">
                              {item.amount >= 0 ? "+" : ""}
                              {Number(item.amount).toFixed(2)}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={breakdownSaving}
                            onClick={() =>
                              removeAdjustment(breakdownRecord, idx)
                            }
                          >
                            Remove
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}

      {typeof document !== "undefined" && payslipRecord
        ? createPortal(
            <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4 overflow-auto">
              <div className="w-full max-w-xl bg-white rounded-lg border shadow-xl max-h-[90vh] overflow-auto">
                <div className="px-4 py-3 border-b flex items-center justify-between">
                  <h2 className="font-semibold">Payslip View</h2>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setPayslipRecord(null)}
                  >
                    Close
                  </Button>
                </div>
                <div className="p-4 space-y-2 text-sm">
                  <p>
                    <span className="font-medium">Employee:</span>{" "}
                    {payslipRecord.employeeName}
                  </p>
                  <p>
                    <span className="font-medium">Month:</span> BS{" "}
                    {payslipRecord.bsYear}/
                    {String(payslipRecord.bsMonth).padStart(2, "0")}
                  </p>
                  <p>
                    <span className="font-medium">Wage Type:</span>{" "}
                    {payslipRecord.wageType}
                  </p>
                  <p>
                    <span className="font-medium">Work Units:</span>{" "}
                    {numeric(payslipRecord.workUnits).toFixed(2)}
                  </p>
                  <p>
                    <span className="font-medium">Base:</span> ₹
                    {numeric(payslipRecord.baseAmount).toFixed(2)}
                  </p>
                  {numeric(payslipRecord.incentiveAmount) > 0 && (
                    <p>
                      <span className="font-medium">Incentive:</span> +₹
                      {numeric(payslipRecord.incentiveAmount).toFixed(2)}
                    </p>
                  )}
                  <p>
                    <span className="font-medium">Total:</span> ₹
                    {numeric(payslipRecord.totalAmount).toFixed(2)}
                  </p>
                  <p>
                    <span className="font-medium">Status:</span>{" "}
                    {payslipRecord.status}
                  </p>
                  <p>
                    <span className="font-medium">Generated At:</span>{" "}
                    {formatDateTime(payslipRecord.generatedAt)}
                  </p>
                  <div className="pt-2 border-t">
                    <p className="font-medium mb-1">Breakdown</p>
                    {numeric(payslipRecord.incentiveAmount) > 0 && (
                      <div className="mb-2 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs text-emerald-700">
                        Incentives from points add +₹
                        {numeric(payslipRecord.incentiveAmount).toFixed(2)} to
                        this payslip.
                      </div>
                    )}
                    {payslipRecord.incentiveDetails?.length ? (
                      <ul className="space-y-1 mb-2">
                        {payslipRecord.incentiveDetails.map((item) => (
                          <li
                            key={item.incentiveId}
                            className="flex justify-between text-xs bg-emerald-50 px-2 py-1 rounded"
                          >
                            <span>
                              Incentive {item.threshold} pts
                              {item.description ? ` - ${item.description}` : ""}
                            </span>
                            <span>
                              +₹{Number(item.incentiveAmount).toFixed(2)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    {(payslipRecord.adjustments || []).length ? (
                      <ul className="space-y-1">
                        {payslipRecord.adjustments.map((item, idx) => (
                          <li
                            key={`${item.title}-${idx}`}
                            className="flex justify-between text-xs bg-gray-50 px-2 py-1 rounded"
                          >
                            <span>{item.title}</span>
                            <span>
                              {item.amount >= 0 ? "+₹" : "₹"}
                              {Number(item.amount).toFixed(2)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        No reward/punish breakdown items
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}

      {typeof document !== "undefined" && releaseModalOpen
        ? createPortal(
            <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4 overflow-auto">
              <div className="w-full max-w-md bg-white rounded-lg border shadow-xl max-h-[90vh] overflow-auto">
                <div className="px-4 py-3 border-b flex items-center justify-between">
                  <h2 className="font-semibold">Release Payroll - Account Transaction</h2>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setReleaseModalOpen(false)}
                    disabled={releasing}
                  >
                    Close
                  </Button>
                </div>

                <div className="p-4 space-y-4 text-sm">
                  <div className="rounded-md border bg-gray-50 px-3 py-2">
                    <p className="text-xs text-muted-foreground">
                      Verified payslips to release
                    </p>
                    <p className="font-semibold">
                      {verifiedRecords.length} record(s) · ₹{verifiedTotal.toFixed(2)}
                    </p>
                  </div>

                  {releaseLoading ? (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Loader2 className="w-4 h-4 animate-spin" /> Loading accounts...
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-muted-foreground">
                        Pay from account
                      </label>
                      <select
                        className="w-full border rounded-md px-3 py-2"
                        value={releaseAccountId}
                        onChange={(e) => {
                          setReleaseAccountId(e.target.value);
                          setReleaseError(null);
                        }}
                        disabled={releasing}
                      >
                        <option value="">Select account</option>
                        {releaseAccounts.map((account) => (
                          <option key={account.id} value={account.id}>
                            {account.name} (₹
                            {(
                              numeric(account.totalDebits) - numeric(account.totalCredits)
                            ).toFixed(2)}
                            )
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {releaseError && (
                    <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                      {releaseError}
                    </div>
                  )}

                  <Button
                    className="w-full"
                    onClick={confirmRelease}
                    disabled={releasing || !releaseAccountId || releaseLoading}
                  >
                    {releasing ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Releasing
                      </>
                    ) : (
                      "Confirm & Release Payroll"
                    )}
                  </Button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}


