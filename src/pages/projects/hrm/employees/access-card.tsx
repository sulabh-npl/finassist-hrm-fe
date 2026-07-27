import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { employeesApi } from "@/utils/hrmApi";
import { useToast } from "@/hooks/use-toast";
import { useHrmAccess } from "@/providers/hrm-access-provider";
import { HRM_PERMISSION_LABELS, type HrmPermissionGrant } from "@/types/hrm";

interface Props {
    orgId: string;
    employeeId: string;
    employeeName?: string;
}

/**
 * Role & access administration for a single employee:
 *  - HRM admin promotion (admins only)
 *  - permission delegation (admins and HODs; only permissions the granter holds)
 */
export function EmployeeAccessCard({ orgId, employeeId, employeeName }: Props) {
    const { can, isAdmin, headOfDepartmentIds, me } = useHrmAccess();
    const { toast } = useToast();

    const canManageRoles = can("MANAGE_HRM_ROLES"); // admin only
    const grantable = me?.grantablePermissions ?? [];
    const canDelegate = grantable.length > 0; // admins + HODs

    const [employeeIsAdmin, setEmployeeIsAdmin] = useState(false);
    const [grants, setGrants] = useState<HrmPermissionGrant[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedPermission, setSelectedPermission] = useState("");
    const [scopeDepartmentId, setScopeDepartmentId] = useState<string>(
        isAdmin ? "" : (headOfDepartmentIds[0] ?? ""),
    );
    const [working, setWorking] = useState(false);

    const load = async () => {
        try {
            setLoading(true);
            const [empRes, grantRes] = await Promise.all([
                employeesApi.getById(orgId, employeeId),
                canDelegate
                    ? employeesApi.listPermissions(orgId, employeeId)
                    : Promise.resolve({ data: { data: [] } } as any),
            ]);
            setEmployeeIsAdmin(!!empRes.data?.data?.isAdmin);
            setGrants(grantRes.data?.data ?? []);
        } catch {
            // Non-blocking; the rest of the detail page still works.
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (canManageRoles || canDelegate) {
            void load();
        } else {
            setLoading(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [orgId, employeeId]);

    if (!canManageRoles && !canDelegate) {
        return null;
    }

    const toggleAdmin = async () => {
        try {
            setWorking(true);
            if (employeeIsAdmin) {
                await employeesApi.demoteAdmin(orgId, employeeId);
            } else {
                await employeesApi.promoteAdmin(orgId, employeeId);
            }
            toast({
                title: "Success",
                description: employeeIsAdmin ? "Admin access revoked" : "Promoted to admin",
            });
            await load();
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.response?.data?.message || "Failed to update admin status",
                variant: "destructive",
            });
        } finally {
            setWorking(false);
        }
    };

    const grantPermission = async () => {
        if (!selectedPermission) return;
        try {
            setWorking(true);
            await employeesApi.grantPermissions(
                orgId,
                employeeId,
                [selectedPermission],
                isAdmin ? null : scopeDepartmentId || null,
            );
            toast({ title: "Success", description: "Permission granted" });
            setSelectedPermission("");
            await load();
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.response?.data?.message || "Failed to grant permission",
                variant: "destructive",
            });
        } finally {
            setWorking(false);
        }
    };

    const revokePermission = async (grantId: string) => {
        try {
            await employeesApi.revokePermission(orgId, employeeId, grantId);
            toast({ title: "Success", description: "Permission revoked" });
            await load();
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.response?.data?.message || "Failed to revoke permission",
                variant: "destructive",
            });
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Access & Role</CardTitle>
                <CardDescription>
                    Manage admin status and delegated permissions for {employeeName || "this employee"}.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                {canManageRoles && (
                    <div className="flex items-center justify-between border rounded-md p-3">
                        <div>
                            <p className="font-medium text-sm">HRM Administrator</p>
                            <p className="text-xs text-muted-foreground">
                                Admins have full access to every HRM module.
                            </p>
                        </div>
                        <div className="flex items-center gap-3">
                            <Badge variant={employeeIsAdmin ? "default" : "outline"}>
                                {employeeIsAdmin ? "Admin" : "Not admin"}
                            </Badge>
                            <Button
                                variant={employeeIsAdmin ? "outline" : "default"}
                                size="sm"
                                disabled={working || loading}
                                onClick={toggleAdmin}
                            >
                                {employeeIsAdmin ? "Revoke admin" : "Make admin"}
                            </Button>
                        </div>
                    </div>
                )}

                {canDelegate && (
                    <div className="space-y-3">
                        <div>
                            <p className="font-medium text-sm">Delegated permissions</p>
                            <p className="text-xs text-muted-foreground">
                                Grant specific actions you hold (e.g. creating projects).
                            </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            {grants.length === 0 ? (
                                <span className="text-sm text-muted-foreground">
                                    No delegated permissions.
                                </span>
                            ) : (
                                grants.map((grant) => (
                                    <Badge
                                        key={grant.id}
                                        variant="secondary"
                                        className="flex items-center gap-2 py-1"
                                    >
                                        {HRM_PERMISSION_LABELS[grant.permission] || grant.permission}
                                        <button
                                            type="button"
                                            className="text-red-600 hover:text-red-800"
                                            onClick={() => revokePermission(grant.id)}
                                            aria-label="Revoke permission"
                                        >
                                            ✕
                                        </button>
                                    </Badge>
                                ))
                            )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <select
                                className="flex-1 min-w-[200px] border rounded-md px-3 py-2 text-sm bg-background"
                                value={selectedPermission}
                                onChange={(e) => setSelectedPermission(e.target.value)}
                            >
                                <option value="">Select a permission…</option>
                                {grantable.map((perm) => (
                                    <option key={perm} value={perm}>
                                        {HRM_PERMISSION_LABELS[perm] || perm}
                                    </option>
                                ))}
                            </select>

                            {!isAdmin && headOfDepartmentIds.length > 1 && (
                                <select
                                    className="border rounded-md px-3 py-2 text-sm bg-background"
                                    value={scopeDepartmentId}
                                    onChange={(e) => setScopeDepartmentId(e.target.value)}
                                >
                                    {headOfDepartmentIds.map((deptId) => (
                                        <option key={deptId} value={deptId}>
                                            {deptId}
                                        </option>
                                    ))}
                                </select>
                            )}

                            <Button
                                size="sm"
                                disabled={!selectedPermission || working}
                                onClick={grantPermission}
                            >
                                Grant
                            </Button>
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
