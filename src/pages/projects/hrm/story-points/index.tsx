import { useEffect, useState } from "react";
import { useParams } from "@/pages/projects/hrm/router";
import { Input } from "@/components/ui/input";
import { tasksApi } from "@/utils/hrmApi";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/providers/auth-provider";
import { useHrmAccess } from "@/providers/hrm-access-provider";
import { Loader2, Search } from "lucide-react";

interface StoryPointsData {
    userId: string;
    userName: string;
    totalPoints: number;
    tasksCompleted: number;
    monthlyData: { month: string; points: number }[];
}

export default function StoryPointsPage() {
    const { orgId } = useParams<{ orgId: string }>();
    const { access } = useAuth();
    const { isAdmin: isOwner } = useHrmAccess();
    const { toast } = useToast();

    const [loading, setLoading] = useState(true);
    const [data, setData] = useState<StoryPointsData | null>(null);
    const [employeesList, setEmployeesList] = useState<StoryPointsData[]>([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth());
    const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());

    // Determine admin status
    const currentOrgAccess = access?.find((org) => org.organizationId === orgId);
    const isAdmin =
        currentOrgAccess?.accessLevel === "ADMIN" ||
        currentOrgAccess?.accessLevel === "OWNER" ||
        isOwner;

    useEffect(() => {
        if (isAdmin) {
            fetchAdminDashboard();
        } else {
            fetchUserPoints();
        }
    }, [selectedMonth, selectedYear]);

    const fetchUserPoints = async () => {
        try {
            setLoading(true);
            const response = await tasksApi.userMonthlyPoints(
                orgId!,
                selectedMonth + 1,
                selectedYear,
            );
            if (response.data.success) {
                setData(response.data.data);
            }
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.response?.data?.message || "Failed to fetch story points",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const fetchAdminDashboard = async () => {
        try {
            setLoading(true);
            const response = await tasksApi.adminLeaderboard(
                orgId!,
                selectedMonth + 1,
                selectedYear,
            );
            if (response.data.success) {
                setEmployeesList(response.data.data || []);
            }
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.response?.data?.message || "Failed to fetch dashboard",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const filteredEmployees = employeesList.filter((emp) =>
        emp.userName.toLowerCase().includes(searchTerm.toLowerCase()),
    );

    const months = [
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

    const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold">Story Points</h1>
            </div>

            {/* Filters */}
            <div className="bg-gray-50 p-4 rounded-lg border space-y-3">
                <div className="flex flex-col md:flex-row gap-3">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Month
                        </label>
                        <select
                            value={selectedMonth}
                            onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                            className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                            {months.map((month, index) => (
                                <option key={index} value={index}>
                                    {month}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Year</label>
                        <select
                            value={selectedYear}
                            onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                            className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                            {years.map((year) => (
                                <option key={year} value={year}>
                                    {year}
                                </option>
                            ))}
                        </select>
                    </div>

                    {isAdmin && (
                        <div className="flex-1">
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Search Employee
                            </label>
                            <div className="relative">
                                <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                                <Input
                                    placeholder="Search by name..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="pl-10"
                                />
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {loading ? (
                <div className="flex items-center justify-center h-64">
                    <Loader2 className="w-8 h-8 animate-spin" />
                </div>
            ) : isAdmin ? (
                // Admin View - Leaderboard
                <div className="overflow-x-auto border rounded-lg">
                    <table className="w-full">
                        <thead className="bg-gray-50 border-b">
                            <tr>
                                <th className="px-6 py-3 text-left font-semibold">Rank</th>
                                <th className="px-6 py-3 text-left font-semibold">Employee Name</th>
                                <th className="px-6 py-3 text-left font-semibold">Points Earned</th>
                                <th className="px-6 py-3 text-left font-semibold">
                                    Tasks Completed
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredEmployees.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="px-6 py-8 text-center text-gray-500">
                                        {searchTerm
                                            ? "No employees match your search"
                                            : "No story points recorded for this period"}
                                    </td>
                                </tr>
                            ) : (
                                filteredEmployees.map((emp, index) => (
                                    <tr key={emp.userId} className="border-b hover:bg-gray-50">
                                        <td className="px-6 py-4 font-medium">{index + 1}</td>
                                        <td className="px-6 py-4 font-medium">{emp.userName}</td>
                                        <td className="px-6 py-4">
                                            <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-medium">
                                                {emp.totalPoints}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">{emp.tasksCompleted}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            ) : (
                // User View - Personal Points
                data && (
                    <div className="space-y-6">
                        {/* Summary Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="bg-white border rounded-lg p-6">
                                <p className="text-gray-600 text-sm font-medium mb-2">
                                    Total Points
                                </p>
                                <p className="text-4xl font-bold text-blue-600">
                                    {data.totalPoints}
                                </p>
                            </div>

                            <div className="bg-white border rounded-lg p-6">
                                <p className="text-gray-600 text-sm font-medium mb-2">
                                    Tasks Completed
                                </p>
                                <p className="text-4xl font-bold text-green-600">
                                    {data.tasksCompleted}
                                </p>
                            </div>

                            <div className="bg-white border rounded-lg p-6">
                                <p className="text-gray-600 text-sm font-medium mb-2">
                                    Average Points
                                </p>
                                <p className="text-4xl font-bold text-purple-600">
                                    {data.tasksCompleted > 0
                                        ? (data.totalPoints / data.tasksCompleted).toFixed(1)
                                        : "0"}
                                </p>
                            </div>
                        </div>

                        {/* Monthly Breakdown Table */}
                        {data.monthlyData && data.monthlyData.length > 0 && (
                            <div className="bg-white border rounded-lg overflow-hidden">
                                <div className="px-6 py-4 border-b bg-gray-50">
                                    <h2 className="text-lg font-semibold">Monthly Breakdown</h2>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead className="bg-gray-50 border-b">
                                            <tr>
                                                <th className="px-6 py-3 text-left font-semibold">
                                                    Month
                                                </th>
                                                <th className="px-6 py-3 text-left font-semibold">
                                                    Points Earned
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {data.monthlyData.map((item, index) => (
                                                <tr
                                                    key={index}
                                                    className="border-b hover:bg-gray-50"
                                                >
                                                    <td className="px-6 py-4 font-medium">
                                                        {item.month}
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <span className="inline-block bg-blue-100 text-blue-700 px-3 py-1 rounded font-semibold">
                                                            {item.points}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </div>
                )
            )}
        </div>
    );
}


