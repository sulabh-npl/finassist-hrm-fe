import { useEffect, useState } from "react";
import { useParams, useNavigate } from "@/pages/projects/hrm/router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { employeesApi, departmentsApi } from "@/utils/hrmApi";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface Department {
  id: string;
  name: string;
}

interface ManagerOption {
  id: string;
  userId: string;
  name: string;
  jobTitle?: string;
}

export default function CreateEditEmployeePage() {
  const { orgId, empId } = useParams<{ orgId: string; empId?: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(!!empId);
  const [submitting, setSubmitting] = useState(false);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [managerOptions, setManagerOptions] = useState<ManagerOption[]>([]);
  const [formData, setFormData] = useState({
    userId: "",
    name: "",
    jobTitle: "",
    departmentId: "",
    wage: 0,
    wageType: "HOURLY",
    skills: [] as string[],
    reportingManagerUserId: "",
  });
  const [skillInput, setSkillInput] = useState("");
  const { toast } = useToast();

  // State for department creation dialog
  const [isDeptModalOpen, setIsDeptModalOpen] = useState(false);
  const [newDeptName, setNewDeptName] = useState("");
  const [newDeptDesc, setNewDeptDesc] = useState("");
  const [creatingDept, setCreatingDept] = useState(false);

  useEffect(() => {
    fetchDepartments();
    fetchManagers();
    if (empId) {
      fetchEmployee();
    }
  }, [empId]);

  const fetchDepartments = async () => {
    try {
      const response = await departmentsApi.list(orgId!, 1, 100);
      if (response.data.success) {
        setDepartments(response.data.data);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch departments",
        variant: "destructive",
      });
    }
  };

  const fetchManagers = async () => {
    try {
      const response = await employeesApi.list(orgId!, 1, 100);
      if (response.data.success) {
        setManagerOptions(
          (response.data.data || [])
            .filter((e: any) => e.status !== "INVITED" && e.userId)
            .map((e: any) => ({
              id: e.id,
              userId: e.userId,
              name: e.name,
              jobTitle: e.jobTitle,
            })),
        );
      }
    } catch {
      // The form still works without a manager list.
    }
  };

  const handleCreateDepartment = async () => {
    if (!newDeptName.trim()) {
      toast({
        title: "Error",
        description: "Department name is required",
        variant: "destructive",
      });
      return;
    }

    try {
      setCreatingDept(true);
      const response = await departmentsApi.create(orgId!, {
        name: newDeptName.trim(),
        description: newDeptDesc.trim() || undefined,
      });

      if (response.data.success) {
        const newDept = response.data.data;
        // Update the list of departments and sort by name
        setDepartments((prev) => [...prev, newDept].sort((a, b) => a.name.localeCompare(b.name)));
        // Select the newly created department
        setFormData((prev) => ({ ...prev, departmentId: newDept.id }));
        
        toast({
          title: "Success",
          description: "Department created successfully",
        });
        
        // Reset states and close modal
        setNewDeptName("");
        setNewDeptDesc("");
        setIsDeptModalOpen(false);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.response?.data?.message ||
          error.response?.data?.details?.[0]?.message ||
          "Failed to create department",
        variant: "destructive",
      });
    } finally {
      setCreatingDept(false);
    }
  };

  const fetchEmployee = async () => {
    try {
      setLoading(true);
      const response = await employeesApi.get(orgId!, empId!);
      if (response.data.success) {
        const emp = response.data.data;
        setFormData({
          userId: emp.userId || "",
          name: emp.name || "",
          jobTitle: emp.jobTitle,
          departmentId: emp.departmentId,
          wage: emp.wage,
          wageType: emp.wageType || "HOURLY",
          skills: emp.skills || [],
          reportingManagerUserId: emp.reportingManagerUserId || "",
        });
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.response?.data?.message || "Failed to fetch employee",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const addSkill = () => {
    if (skillInput.trim() && !formData.skills.includes(skillInput.trim())) {
      setFormData({
        ...formData,
        skills: [...formData.skills, skillInput.trim()],
      });
      setSkillInput("");
    }
  };

  const removeSkill = (skill: string) => {
    setFormData({
      ...formData,
      skills: formData.skills.filter((s) => s !== skill),
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !formData.userId.trim() ||
      !formData.name.trim() ||
      !formData.jobTitle.trim() ||
      !formData.departmentId ||
      isNaN(formData.wage) ||
      formData.wage <= 0
    ) {
      toast({
        title: "Error",
        description:
          "Please fill in all required fields correctly (User ID, Name, Job Title, Department, Wage > 0)",
        variant: "destructive",
      });
      return;
    }

    try {
      setSubmitting(true);
      // Ensure wage is sent as a number
      const dataToSend = {
        ...formData,
        wage: Number(formData.wage),
        reportingManagerUserId: formData.reportingManagerUserId || null,
      };
      if (empId) {
        await employeesApi.update(orgId!, empId, dataToSend);
        toast({
          title: "Success",
          description: "Employee updated successfully",
        });
      } else {
        await employeesApi.create(orgId!, dataToSend);
        toast({
          title: "Success",
          description: "Employee created successfully",
        });
      }
      navigate(`/dash/projects/${orgId}/hrm/employees`);
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.response?.data?.message ||
          error.response?.data?.details?.[0]?.message ||
          "Failed to save employee",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-3xl font-bold mb-6">
        {empId ? "Edit Employee" : "Add Employee"}
      </h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-2">User ID *</label>
          <Input
            type="text"
            value={formData.userId}
            onChange={(e) =>
              setFormData({ ...formData, userId: e.target.value })
            }
            placeholder="User ID from system"
            required
            disabled={!!empId}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Name *</label>
          <Input
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="Employee full name"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Job Title *</label>
          <Input
            type="text"
            value={formData.jobTitle}
            onChange={(e) =>
              setFormData({ ...formData, jobTitle: e.target.value })
            }
            placeholder="e.g., Senior Developer"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Department *</label>
          <div className="flex gap-2">
            <select
              className="flex-1 border rounded-md px-3 py-2 bg-background text-foreground"
              value={formData.departmentId}
              onChange={(e) =>
                setFormData({ ...formData, departmentId: e.target.value })
              }
              required
            >
              <option value="">Select Department</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
                </option>
              ))}
            </select>
            <Dialog open={isDeptModalOpen} onOpenChange={setIsDeptModalOpen}>
              <DialogTrigger asChild>
                <Button type="button" variant="outline">
                  + Add New
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Create Department</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Department Name *</label>
                    <Input
                      placeholder="e.g., Engineering"
                      value={newDeptName}
                      onChange={(e) => setNewDeptName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Description</label>
                    <Input
                      placeholder="Brief department description"
                      value={newDeptDesc}
                      onChange={(e) => setNewDeptDesc(e.target.value)}
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-3 mt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsDeptModalOpen(false)}
                    disabled={creatingDept}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={handleCreateDepartment}
                    disabled={creatingDept}
                  >
                    {creatingDept && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    Create
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            Reporting Manager
          </label>
          <select
            className="w-full border rounded-md px-3 py-2 bg-background text-foreground"
            value={formData.reportingManagerUserId}
            onChange={(e) =>
              setFormData({ ...formData, reportingManagerUserId: e.target.value })
            }
          >
            <option value="">None (admin / department head)</option>
            {managerOptions
              .filter((m) => m.userId !== formData.userId)
              .map((m) => (
                <option key={m.userId} value={m.userId}>
                  {m.name}
                  {m.jobTitle ? ` — ${m.jobTitle}` : ""}
                </option>
              ))}
          </select>
          <p className="text-xs text-gray-500 mt-1">
            Every employee (except admins and department heads) should report to a
            manager, who can view and approve their requests.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">Wage *</label>
            <Input
              type="number"
              step="0.01"
              value={formData.wage || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  wage: e.target.value === "" ? 0 : parseFloat(e.target.value),
                })
              }
              placeholder="0.00"
              required
              min="0"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Wage Type *
            </label>
            <select
              className="w-full border rounded-md px-3 py-2"
              value={formData.wageType}
              onChange={(e) =>
                setFormData({ ...formData, wageType: e.target.value })
              }
            >
              <option value="HOURLY">Hourly</option>
              <option value="DAILY">Daily</option>
              <option value="MONTHLY">Monthly</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Skills</label>
          <div className="flex gap-2 mb-2">
            <Input
              type="text"
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) =>
                e.key === "Enter" && (e.preventDefault(), addSkill())
              }
              placeholder="Add a skill and press Enter"
            />
            <Button type="button" onClick={addSkill} variant="outline">
              Add
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {formData.skills.map((skill) => (
              <span
                key={skill}
                className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm flex items-center gap-2"
              >
                {skill}
                <button
                  type="button"
                  onClick={() => removeSkill(skill)}
                  className="hover:text-blue-600"
                >
                  ✕
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="flex gap-4">
          <Button type="submit" disabled={submitting}>
            {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            {empId ? "Update Employee" : "Add Employee"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate(`/dash/projects/${orgId}/hrm/employees`)}
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}


