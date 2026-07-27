"use client";

import { useEffect, useState } from "react";
import { useParams } from "@/pages/projects/hrm/router";
import { useHrmAccess } from "@/providers/hrm-access-provider";
import { useToast } from "@/hooks/use-toast";
import { incentivesApi, departmentsApi } from "@/utils/hrmApi";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import IncentiveForm, {
  type IncentiveFormData,
} from "@/components/modules/incentive-form";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface Incentive {
  id: string;
  departmentId: string;
  department: {
    id: string;
    name: string;
  };
  storyPointThreshold: number;
  incentiveAmount: number;
  description?: string;
  isActive: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

interface Department {
  id: string;
  name: string;
}

const IncentivesPage = () => {
  const { orgId } = useParams<{ orgId: string }>();
  const { isAdmin: isOwner } = useHrmAccess();
  const { toast } = useToast();

  const [incentives, setIncentives] = useState<Incentive[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const page = 1; // Pagination support for future implementation
  const limit = 10;

  // Load incentives and departments
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [incentivesRes, departmentsRes] = await Promise.all([
          incentivesApi.list(orgId!, page, limit),
          departmentsApi.list(orgId!, 1, 100),
        ]);

        setIncentives(incentivesRes.data.data || []);
        setDepartments(departmentsRes.data.data || []);
      } catch (error: any) {
        toast({
          title: "Error",
          description:
            error?.response?.data?.message || "Failed to load incentives",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    if (orgId) {
      loadData();
    }
  }, [orgId, page]);

  const handleCreate = async (data: IncentiveFormData) => {
    await incentivesApi.create(orgId!, {
      ...data,
      storyPointThreshold: parseInt(String(data.storyPointThreshold)),
      incentiveAmount: parseFloat(String(data.incentiveAmount)),
    });

    const res = await incentivesApi.list(orgId!, page, limit);
    setIncentives(res.data.data || []);

    toast({
      title: "Success",
      description: "Incentive created successfully",
    });
  };

  const handleUpdate = async (id: string, data: IncentiveFormData) => {
    await incentivesApi.update(orgId!, id, {
      ...data,
      storyPointThreshold: parseInt(String(data.storyPointThreshold)),
      incentiveAmount: parseFloat(String(data.incentiveAmount)),
    });

    const res = await incentivesApi.list(orgId!, page, limit);
    setIncentives(res.data.data || []);

    toast({
      title: "Success",
      description: "Incentive updated successfully",
    });
  };

  const handleDelete = async (id: string) => {
    try {
      await incentivesApi.delete(orgId!, id);

      // Reload incentives
      const res = await incentivesApi.list(orgId!, page, limit);
      setIncentives(res.data.data || []);

      toast({
        title: "Success",
        description: "Incentive deleted successfully",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error?.response?.data?.message || "Failed to delete incentive",
        variant: "destructive",
      });
    }
  };

  if (!isOwner) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <h1 className="text-2xl font-bold text-red-600">Access Denied</h1>
          <p className="text-gray-600 mt-2">
            You don't have permission to manage incentives.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Incentives Management</h1>
          <p className="text-gray-600 mt-2">
            Create and manage story point-based incentives for departments
          </p>
        </div>
        <IncentiveForm
          trigger={<Button>Add Incentive</Button>}
          departments={departments}
          onSubmit={handleCreate}
        />
      </div>

      {loading ? (
        <div className="text-center py-12">
          <p className="text-gray-600">Loading incentives...</p>
        </div>
      ) : incentives.length === 0 ? (
        <div className="text-center py-12 border border-dashed rounded-lg">
          <p className="text-gray-600">No incentives created yet.</p>
          <p className="text-sm text-gray-500 mt-2">
            Create your first incentive to get started.
          </p>
        </div>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead>Department</TableHead>
                <TableHead>Story Points</TableHead>
                <TableHead>Incentive Amount</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {incentives.map((incentive) => (
                <TableRow key={incentive.id}>
                  <TableCell className="font-medium">
                    {incentive.department.name}
                  </TableCell>
                  <TableCell>{incentive.storyPointThreshold} pts</TableCell>
                  <TableCell>
                    $
                    {typeof incentive.incentiveAmount === "number"
                      ? incentive.incentiveAmount.toFixed(2)
                      : (
                          parseFloat(String(incentive.incentiveAmount)) || 0
                        ).toFixed(2)}
                  </TableCell>
                  <TableCell className="text-sm text-gray-600 max-w-xs truncate">
                    {incentive.description || "-"}
                  </TableCell>
                  <TableCell>
                    <span
                      className={`inline-block px-2 py-1 text-xs font-semibold rounded-full ${
                        incentive.isActive
                          ? "bg-green-100 text-green-800"
                          : "bg-gray-100 text-gray-800"
                      }`}
                    >
                      {incentive.isActive ? "Active" : "Inactive"}
                    </span>
                  </TableCell>
                  <TableCell className="space-x-2">
                    <IncentiveForm
                      trigger={
                        <Button variant="outline" size="sm">
                          Edit
                        </Button>
                      }
                      departments={departments}
                      onSubmit={(data) => handleUpdate(incentive.id, data)}
                      initialData={{
                        departmentId: incentive.departmentId,
                        storyPointThreshold: incentive.storyPointThreshold,
                        incentiveAmount: incentive.incentiveAmount,
                        description: incentive.description,
                        isActive: incentive.isActive,
                      }}
                      isEditing={true}
                    />
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm">
                          Delete
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogTitle>Delete Incentive</AlertDialogTitle>
                        <AlertDialogDescription>
                          Are you sure you want to delete this incentive? This
                          action cannot be undone.
                        </AlertDialogDescription>
                        <div className="flex gap-2 justify-end">
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(incentive.id)}
                            className="bg-red-600 hover:bg-red-700"
                          >
                            Delete
                          </AlertDialogAction>
                        </div>
                      </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
};

export default IncentivesPage;


