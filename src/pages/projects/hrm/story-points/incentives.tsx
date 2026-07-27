"use client";

import { useEffect, useState } from "react";
import { useParams } from "@/pages/projects/hrm/router";
import { useAuth } from "@/providers/auth-provider";
import { useToast } from "@/hooks/use-toast";
import { incentivesApi, employeesApi } from "@/utils/hrmApi";
import { Card } from "@/components/ui/card";
import { Loader2, Trophy, Target, TrendingUp } from "lucide-react";

interface Incentive {
  incentiveId: string;
  threshold: number;
  incentiveAmount: number;
  description?: string;
  currentPoints: number;
  isEarned: boolean;
  earnedAt?: string;
  progress: string;
  progressPercentage: number;
}

interface EmployeeInfo {
  id: string;
  name: string;
  jobTitle: string;
  departmentId: string;
}

const EmployeeIncentivesPage = () => {
  const { orgId } = useParams<{ orgId: string }>();
  const { user } = useAuth();
  const { toast } = useToast();

  const [incentives, setIncentives] = useState<Incentive[]>([]);
  const [employeeInfo, setEmployeeInfo] = useState<EmployeeInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadIncentivesData();
  }, [orgId, user]);

  const loadIncentivesData = async () => {
    try {
      setLoading(true);

      // Get current employee info
      if (user?.id) {
        const employeesResponse = await employeesApi.list(orgId!, 1, 100, {
          search: user.id,
        });
        const employees = employeesResponse.data?.data || [];
        const currentEmployee = employees.find(
          (emp: any) => emp.userId === user.id,
        );

        if (currentEmployee) {
          setEmployeeInfo({
            id: currentEmployee.id,
            name: currentEmployee.name,
            jobTitle: currentEmployee.jobTitle,
            departmentId: currentEmployee.departmentId,
          });

          // Get incentive progress for this employee
          const incentiveResponse = await incentivesApi.getEmployeeProgress(
            orgId!,
            currentEmployee.id,
          );

          setIncentives(incentiveResponse.data?.data || []);
        }
      }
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

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex justify-center items-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">My Incentives</h1>
        <p className="text-gray-600 mt-2">
          {employeeInfo
            ? `Your current incentive progress for the ${employeeInfo.jobTitle} position`
            : "View your incentive targets and progress"}
        </p>
      </div>

      {/* Employee Info Card */}
      {employeeInfo && (
        <Card className="bg-gradient-to-r from-blue-50 to-blue-100 border-blue-200 p-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center">
              <Trophy className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-800">
                {employeeInfo.name}
              </h2>
              <p className="text-sm text-gray-600">{employeeInfo.jobTitle}</p>
            </div>
          </div>
        </Card>
      )}

      {/* Incentives List */}
      {incentives.length === 0 ? (
        <Card className="p-8 text-center">
          <Target className="w-12 h-12 mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-semibold text-gray-600">
            No Active Incentives
          </h3>
          <p className="text-sm text-gray-500 mt-2">
            There are no active incentives for your department at this time.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {incentives.map((incentive) => (
            <Card
              key={incentive.incentiveId}
              className={`p-6 border-2 transition-all ${
                incentive.isEarned
                  ? "border-green-300 bg-green-50"
                  : "border-gray-200 hover:border-blue-300"
              }`}
            >
              {/* Header */}
              <div className="flex justify-between items-start mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingUp
                      className={`w-5 h-5 ${
                        incentive.isEarned ? "text-green-600" : "text-blue-600"
                      }`}
                    />
                    <h3 className="font-semibold text-lg">
                      ${incentive.incentiveAmount.toFixed(2)} Incentive
                    </h3>
                  </div>
                  {incentive.description && (
                    <p className="text-xs text-gray-600 mb-2">
                      {incentive.description}
                    </p>
                  )}
                </div>
                {incentive.isEarned && (
                  <span className="inline-block px-3 py-1 bg-green-600 text-white text-xs font-semibold rounded-full">
                    ✓ Earned
                  </span>
                )}
              </div>

              {/* Progress Info */}
              <div className="space-y-3">
                {/* Points Display */}
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-700">
                    Story Points:
                  </span>
                  <span className="text-lg font-bold text-blue-600">
                    {incentive.progress}
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center text-xs text-gray-600">
                    <span>Progress</span>
                    <span>{incentive.progressPercentage}%</span>
                  </div>
                  <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        incentive.isEarned ? "bg-green-500" : "bg-blue-500"
                      }`}
                      style={{
                        width: `${Math.min(incentive.progressPercentage, 100)}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Status Text */}
                <div className="text-xs">
                  {incentive.isEarned ? (
                    <p className="text-green-700 font-medium">
                      🎉 You've earned this incentive!
                      {incentive.earnedAt && (
                        <span className="block text-gray-600 font-normal">
                          Earned on{" "}
                          {new Date(incentive.earnedAt).toLocaleDateString()}
                        </span>
                      )}
                    </p>
                  ) : (
                    <p className="text-gray-600">
                      Reach {incentive.threshold} story points to earn this
                      bonus
                    </p>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Info Section */}
      <Card className="bg-blue-50 border-blue-200 p-6">
        <h3 className="font-semibold text-gray-800 mb-3">
          How Incentives Work
        </h3>
        <ul className="space-y-2 text-sm text-gray-700">
          <li className="flex gap-2">
            <span className="text-blue-600 font-bold">•</span>
            <span>
              Incentives are earned by completing tasks and reaching story point
              targets
            </span>
          </li>
          <li className="flex gap-2">
            <span className="text-blue-600 font-bold">•</span>
            <span>
              Once you reach the story point threshold, the incentive is
              automatically earned
            </span>
          </li>
          <li className="flex gap-2">
            <span className="text-blue-600 font-bold">•</span>
            <span>Incentives are permanent once earned and never expire</span>
          </li>
          <li className="flex gap-2">
            <span className="text-blue-600 font-bold">•</span>
            <span>
              Your department admin can create and manage incentive programs
            </span>
          </li>
        </ul>
      </Card>
    </div>
  );
};

export default EmployeeIncentivesPage;


