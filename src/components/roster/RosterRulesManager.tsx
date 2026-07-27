import { useCallback, useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { rosterApi } from "@/utils/hrmApi";
import type { RosterRule, RosterRuleType, CreateRosterRuleInput } from "@/types/roster";
import { Trash2, Edit } from "lucide-react";

interface RosterRulesManagerProps {
  projectId: string;
  rules?: RosterRule[];
  onRefresh?: () => void;
}

const RULE_TYPES: { value: RosterRuleType; label: string; description: string }[] = [
  {
    value: "MAX_CONSECUTIVE_NIGHTS",
    label: "Max Consecutive Nights",
    description: "Maximum consecutive night shifts allowed",
  },
  {
    value: "MIN_DAYS_OFF",
    label: "Min Days Off",
    description: "Minimum days off required per week",
  },
  {
    value: "MAX_SHIFTS_PER_WEEK",
    label: "Max Shifts Per Week",
    description: "Maximum shifts allowed per week",
  },
  {
    value: "MAX_HOURS_PER_WEEK",
    label: "Max Hours Per Week",
    description: "Maximum working hours per week",
  },
  {
    value: "MIN_HOURS_BETWEEN_SHIFTS",
    label: "Min Hours Between Shifts",
    description: "Minimum hours required between shifts",
  },
];

export default function RosterRulesManager({
  projectId,
  rules: rulesProp,
  onRefresh,
}: RosterRulesManagerProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingRule, setEditingRule] = useState<RosterRule | null>(null);
  const [rules, setRules] = useState<RosterRule[]>(rulesProp ?? []);
  const [loadingRules, setLoadingRules] = useState(!rulesProp);

  const fetchRules = useCallback(async () => {
    if (!projectId) return;
    setLoadingRules(true);
    try {
      const response = await rosterApi.getRules(projectId);
      setRules(response.data?.data || response.data?.rules || []);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Failed to load roster rules");
    } finally {
      setLoadingRules(false);
    }
  }, [projectId]);

  useEffect(() => {
    if (rulesProp) {
      setRules(rulesProp);
      return;
    }
    void fetchRules();
  }, [rulesProp, fetchRules]);

  const refreshRules = () => {
    if (onRefresh) {
      onRefresh();
      return;
    }
    void fetchRules();
  };

  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    formState: { errors },
  } = useForm<CreateRosterRuleInput>({
    defaultValues: {
      name: "",
      ruleType: "MAX_CONSECUTIVE_NIGHTS",
      ruleValue: {},
      isActive: true,
    },
  });

  const selectedRuleType = watch("ruleType");

  const handleEdit = (rule: RosterRule) => {
    setEditingRule(rule);
    reset({
      name: rule.name,
      ruleType: rule.ruleType,
      ruleValue: rule.ruleValue,
      isActive: rule.isActive,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (ruleId: string) => {
    if (!confirm("Are you sure you want to delete this rule?")) return;
    try {
      await rosterApi.deleteRule(projectId, ruleId);
      toast.success("Rule deleted successfully");
      refreshRules();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Failed to delete rule");
    }
  };

  const onSubmit = async (data: CreateRosterRuleInput) => {
    setIsSubmitting(true);
    try {
      if (editingRule) {
        await rosterApi.updateRule(projectId, editingRule.id, data);
        toast.success("Rule updated successfully");
      } else {
        await rosterApi.createRule(projectId, data);
        toast.success("Rule created successfully");
      }
      setIsDialogOpen(false);
      setEditingRule(null);
      reset();
      refreshRules();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Failed to save rule");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getRuleValueField = () => {
    switch (selectedRuleType) {
      case "MAX_CONSECUTIVE_NIGHTS":
        return (
          <Input
            type="number"
            placeholder="e.g., 3"
            min={1}
            {...register("ruleValue.maxNights", {
              required: "Value is required",
              min: { value: 1, message: "Must be at least 1" },
            })}
          />
        );
      case "MIN_DAYS_OFF":
        return (
          <Input
            type="number"
            placeholder="e.g., 1"
            min={1}
            max={7}
            {...register("ruleValue.minDays", {
              required: "Value is required",
              min: { value: 1, message: "Must be at least 1" },
              max: { value: 7, message: "Cannot exceed 7" },
            })}
          />
        );
      case "MAX_SHIFTS_PER_WEEK":
        return (
          <Input
            type="number"
            placeholder="e.g., 6"
            min={1}
            {...register("ruleValue.maxShifts", {
              required: "Value is required",
              min: { value: 1, message: "Must be at least 1" },
            })}
          />
        );
      case "MAX_HOURS_PER_WEEK":
        return (
          <Input
            type="number"
            placeholder="e.g., 48"
            min={1}
            {...register("ruleValue.maxHours", {
              required: "Value is required",
              min: { value: 1, message: "Must be at least 1" },
            })}
          />
        );
      case "MIN_HOURS_BETWEEN_SHIFTS":
        return (
          <Input
            type="number"
            placeholder="e.g., 12"
            min={1}
            {...register("ruleValue.minHours", {
              required: "Value is required",
              min: { value: 1, message: "Must be at least 1" },
            })}
          />
        );
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Roster Rules</h3>
        <Dialog
          open={isDialogOpen}
          onOpenChange={(open) => {
            setIsDialogOpen(open);
            if (!open) {
              setEditingRule(null);
              reset();
            }
          }}
        >
          <DialogTrigger asChild>
            <Button>Add Rule</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingRule ? "Edit Rule" : "Create Rule"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <Label htmlFor="name">Rule Name *</Label>
                <Input
                  id="name"
                  placeholder="e.g., Night Shift Limit"
                  {...register("name", { required: "Name is required" })}
                />
                {errors.name && (
                  <p className="text-sm text-red-500 mt-1">{errors.name.message}</p>
                )}
              </div>

              <div>
                <Label htmlFor="ruleType">Rule Type *</Label>
                <Controller
                  name="ruleType"
                  control={control}
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="ruleType">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {RULE_TYPES.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              <div>
                <Label>
                  Value *{" "}
                  <span className="text-sm text-muted-foreground">
                    {RULE_TYPES.find((t) => t.value === selectedRuleType)?.description}
                  </span>
                </Label>
                {getRuleValueField()}
              </div>

              <div className="flex items-center space-x-2">
                <Controller
                  name="isActive"
                  control={control}
                  render={({ field }) => (
                    <Switch id="isActive" checked={field.value} onCheckedChange={field.onChange} />
                  )}
                />
                <Label htmlFor="isActive" className="cursor-pointer">
                  Active
                </Label>
              </div>

              <div className="flex gap-2 justify-end pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsDialogOpen(false)}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Saving..." : editingRule ? "Update" : "Create"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {loadingRules ? (
          <Card>
            <CardContent className="pt-6 text-center text-muted-foreground">
              Loading rules...
            </CardContent>
          </Card>
        ) : rules.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center text-muted-foreground">
              No rules configured. Add rules to enforce roster constraints.
            </CardContent>
          </Card>
        ) : (
          rules.map((rule) => (
            <Card key={rule.id}>
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-base">{rule.name}</CardTitle>
                    <CardDescription>
                      {RULE_TYPES.find((t) => t.value === rule.ruleType)?.label}
                    </CardDescription>
                  </div>
                  <div className="flex gap-2 items-center">
                    <Badge variant={rule.isActive ? "default" : "secondary"}>
                      {rule.isActive ? "Active" : "Inactive"}
                    </Badge>
                    <Button size="sm" variant="ghost" onClick={() => handleEdit(rule)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDelete(rule.id)}
                      className="text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Value: {JSON.stringify(rule.ruleValue)}
                </p>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
