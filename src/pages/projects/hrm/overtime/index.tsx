import { useEffect, useState } from "react";
import { useParams } from "@/pages/projects/hrm/router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/providers/auth-provider";
import { useOrg } from "@/providers/org-provider";
import { useHrmAccess } from "@/providers/hrm-access-provider";
import { departmentsApi, overtimePayRatesApi } from "@/utils/hrmApi";

interface Department {
  id: string;
  name: string;
}

export default function OvertimeByDepartmentPage() {
  const { orgId: routeOrgId } = useParams<{ orgId: string }>();
  const { orgId: contextOrgId } = useOrg();
  const { isAdmin: isOwner } = useHrmAccess();
  const { access, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const orgId = routeOrgId || contextOrgId;

  const [departments, setDepartments] = useState<Department[]>([]);
  const [ratesMap, setRatesMap] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<Record<string, boolean>>({});

  const currentOrgAccess = access?.find((org) => org.organizationId === orgId);
  const isAdmin =
    currentOrgAccess?.accessLevel === "ADMIN" ||
    currentOrgAccess?.accessLevel === "OWNER" ||
    isOwner;

  useEffect(() => {
    if (authLoading || !orgId) return;
    fetchData();
  }, [authLoading, orgId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [dResp, rResp] = await Promise.all([
        departmentsApi.list(orgId as string, 1, 100),
        overtimePayRatesApi.list(orgId as string),
      ]);

      const depts = dResp.data.data || [];
      const rates = (rResp.data.data || []) as any[];

      const map: Record<string, number> = {};
      // map rates whose name matches a department id
      rates.forEach((r) => {
        if (r.name) map[r.name] = Number(r.hourlyRate || 0);
      });

      setDepartments(depts);
      setRatesMap(map);
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.response?.data?.message || "Failed to load data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (deptId: string, value: string) => {
    setRatesMap((s) => ({ ...s, [deptId]: parseFloat(value || "0") }));
  };

  const handleSave = async (deptId: string, deptName: string) => {
    if (!orgId) return;
    const rate = Number(ratesMap[deptId] || 0);
    if (rate <= 0) {
      toast({
        title: "Error",
        description: "Rate must be > 0",
        variant: "destructive",
      });
      return;
    }

    try {
      setSaving((s) => ({ ...s, [deptId]: true }));

      // check existing rate by name == deptId
      const listResp = await overtimePayRatesApi.list(orgId);
      const existing = (listResp.data.data || []).find(
        (r: any) => r.name === deptId,
      );

      if (existing) {
        await overtimePayRatesApi.update(orgId, existing.id, {
          name: deptId,
          hourlyRate: rate,
          description: `Department: ${deptName}`,
          isActive: true,
        });
      } else {
        await overtimePayRatesApi.create(orgId, {
          name: deptId,
          hourlyRate: rate,
          description: `Department: ${deptName}`,
          isActive: true,
        });
      }

      toast({ title: "Saved", description: "Overtime rate saved" });
      await fetchData();
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.response?.data?.message || "Failed to save",
        variant: "destructive",
      });
    } finally {
      setSaving((s) => ({ ...s, [deptId]: false }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Overtime by Department</h1>
          <p className="text-sm text-slate-600 mt-1">
            Set overtime hourly rate per department.
          </p>
        </div>
      </div>

      {!isAdmin ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 text-center">
          <p className="text-sm text-amber-800">
            You don't have permission to access this page.
          </p>
        </div>
      ) : loading ? (
        <div className="p-6 text-sm text-muted-foreground">Loading...</div>
      ) : (
        <div className="rounded-lg border bg-white p-4">
          <table className="w-full text-sm">
            <thead className="border-b bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-2 text-left">Department</th>
                <th className="px-4 py-2 text-left">Hourly Rate ($)</th>
                <th className="px-4 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {departments.map((d) => (
                <tr key={d.id} className="border-b hover:bg-slate-50">
                  <td className="px-4 py-2">{d.name}</td>
                  <td className="px-4 py-2 w-40">
                    <Input
                      type="text"
                      placeholder="0.00"
                      value={ratesMap[d.id] ?? ""}
                      onChange={(e) => handleChange(d.id, e.target.value)}
                    />
                  </td>
                  <td className="px-4 py-2 w-36">
                    <Button
                      onClick={() => handleSave(d.id, d.name)}
                      disabled={!isAdmin || saving[d.id]}
                    >
                      {saving[d.id] ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        "Save"
                      )}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}


