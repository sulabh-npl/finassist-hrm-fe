import { useEffect, useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { departmentsApi } from "@/utils/hrmApi";
import { useToast } from "@/hooks/use-toast";

export interface CreatedDepartment {
  id: string;
  name: string;
}

interface CreateDepartmentDialogProps {
  projectId: string;
  onSuccess?: (department: CreatedDepartment) => void;
}

export function CreateDepartmentDialog({
  projectId,
  onSuccess,
}: CreateDepartmentDialogProps) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    if (!open) {
      setName("");
      setDescription("");
    }
  }, [open]);

  const handleCreate = async () => {
    if (!name.trim()) {
      toast({
        title: "Error",
        description: "Department name is required",
        variant: "destructive",
      });
      return;
    }

    try {
      setSubmitting(true);
      const response = await departmentsApi.create(projectId, {
        name: name.trim(),
        description: description.trim() || undefined,
      });

      const created = response.data?.data ?? response.data;
      const department: CreatedDepartment = {
        id: String(created.id),
        name: String(created.name || name.trim()),
      };

      toast({
        title: "Success",
        description: "Department created successfully",
      });

      onSuccess?.(department);
      setOpen(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.response?.data?.message || "Failed to create department",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen(true);
        }}
        className="flex w-full items-center justify-center gap-1.5 px-3 py-2 text-sm text-blue-600 hover:bg-blue-50 transition-colors"
      >
        <Plus className="h-4 w-4" />
        Create new department
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create Department</DialogTitle>
            <DialogDescription>
              Add a department without leaving this form.
            </DialogDescription>
          </DialogHeader>

          <div
            className="space-y-4"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                e.stopPropagation();
                void handleCreate();
              }
            }}
          >
            <div>
              <label className="block text-sm font-medium mb-1">Name *</label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Engineering, HR, Sales"
                autoFocus
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Description
              </label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional description..."
                rows={3}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={submitting}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  void handleCreate();
                }}
              >
                {submitting && (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                )}
                Create Department
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
