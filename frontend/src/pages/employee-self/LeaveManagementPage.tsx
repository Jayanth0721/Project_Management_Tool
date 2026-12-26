import { useState, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useToast } from "@/components/ui/use-toast";
import api from "@/lib/api";
import { LeaveBalanceResponse } from "@/schemas/employee_self_service";

export function LeaveManagementPage() {
  const [leaveBalances, setLeaveBalances] = useState<LeaveBalanceResponse[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    fetchLeaveData();
  }, []);

  const fetchLeaveData = async () => {
    setLoading(true);
    try {
      // Fetch leave balances
      const balancesResponse = await api.get("/api/v1/employee-self/leave-balances");
      setLeaveBalances(balancesResponse.data);
      
      // Fetch leave requests
      const requestsResponse = await api.get("/api/v1/employee-self/leave-request");
      // Note: This endpoint may not exist yet, so we'll handle the case where it returns 404
      setLeaveRequests(requestsResponse.data || []);
    } catch (error: any) {
      // Ignore errors for leave requests if endpoint doesn't exist
      console.log("Leave requests endpoint may not be available yet");
      setLeaveRequests([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitLeaveRequest = async (leaveData: {
    leave_type: string;
    start_date: string;
    end_date: string;
    reason: string;
  }) => {
    setLoading(true);
    try {
      const response = await api.post("/api/v1/employee-self/leave-request", leaveData);
      setLeaveRequests(prev => [response.data, ...prev]);
      fetchLeaveData(); // Refresh the data
      toast({
        title: "Success",
        description: "Leave request submitted successfully",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to submit leave request: " + (error.response?.detail || error.message),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <span>Loading leave data...</span>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-3xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">Leave Management</h2>
      
      // Leave Balances Section
      <div className="mb-6 p-4 bg-gray-50 rounded-lg">
        <h3 className="text-lg font-medium mb-4">Leave Balances</h3>
        {leaveBalances.length === 0 ? (
          <p className="text-gray-500">No leave balance data available</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {leaveBalances.map((balance) => (
              <div key={balance.leave_type} className="p-3 rounded border text-center">
                <p className="text-xs text-gray-500 mb-1">{balance.leave_type}</p>
                <p className="text-2xl font-bold text-primary">{balance.remaining_balance.toFixed(1)}</p>
                <p className="text-xs text-gray-400">Remaining</p>
                <p className="text-xs text-gray-400">Allocated: {balance.annual_allocated.toFixed(1)}</p>
              </div>
            ))}
          </div>
        )}
      </div>
      
      // Leave Request Form Section
      <div className="mb-6 p-4 bg-white rounded-lg shadow-sm">
        <h3 className="text-lg font-medium mb-4">Submit Leave Request</h3>
        
        <form
          onSubmit={e => {
            e.preventDefault();
            const leaveType = (e.target as any).leave_type.value;
            const startDate = (e.target as any).start_date.value;
            const endDate = (e.target as any).end_date.value;
            const reason = (e.target as any).reason.value;
            
            if (leaveType && startDate && endDate) {
              handleSubmitLeaveRequest({
                leave_type: leaveType,
                start_date: startDate,
                end_date: endDate,
                reason: reason || "",
              });
            } else {
              toast({
                title: "Error",
                description: "Please fill in all required fields",
                variant: "destructive",
              });
            }
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Leave Type</label>
              <select
                name="leave_type"
                className="border rounded p-2 w-full"
              >
                <option value="">Select leave type</option>
                <option value="CL">CL (Casual Leave)</option>
                <option value="EL">EL (Earned Leave)</option>
                <option value="SL">SL (Sick Leave)</option>
                <option value="PL">PL (Privileged Leave)</option>
                <option value="ML">ML (Medical Leave)</option>
                <option value="WFH">WFH (Work From Home)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
              <input
                type="date"
                name="start_date"
                className="border rounded p-2 w-full"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
              <input
                type="date"
                name="end_date"
                className="border rounded p-2 w-full"
              />
            </div>
          </div>
          
          <div className="mt-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Reason (Optional)</label>
            <textarea
              name="reason"
              rows={2}
              className="border rounded p-2 w-full resize-none"
              placeholder="Reason for leave request"
            /></div>
            
            <button
              type="submit"
              className="w-full py-2 px-4 bg-primary text-white rounded hover:bg-primary/90 transition-colors mt-3"
            >
              Submit Request
            </button>
          </div>
        </form>
      </div>
      
      // Leave Requests History Section
      <div>
        <h3 className="text-lg font-medium mb-4">Leave Request History</h3>
        {leaveRequests.length === 0 ? (
          <p className="text-gray-500">No leave requests found</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-gray-200 rounded-lg overflow-hidden">
              <thead>
                <tr className="border-b border-gray-300 bg-gray-50">
                  <th className="p-3 text-left text-sm font-medium text-gray-700">Leave Type</th>
                  <th className="p-3 text-left text-sm font-medium text-gray-700">Period</th>
                  <th className="p-3 text-left text-sm font-medium text-gray-700">Status</th>
                  <th className="p-3 text-left text-sm font-medium text-gray-700">Reason</th>
                  <th className="p-3 text-left text-sm font-medium text-gray-700">Submitted On</th>
                </tr>
              </thead>
              <tbody>
                {leaveRequests.map((request: any) => (
                  <tr key={request.id} className="hover:bg-gray-50">
                    <td className="p-3 text-sm font-medium text-gray-700">{request.leave_type}</td>
                    <td className="p-3 text-sm text-gray-500">
                      {request.start_date?.toLocaleDateString()} - {request.end_date?.toLocaleDateString()}
                    </td>
                    <td className="p-3 text-sm text-gray-500">{request.status}</td>
                    <td className="p-3 text-sm text-gray-500">{request.reason || "No reason provided"}</td>
                    <td className="p-3 text-sm text-gray-500">{request.created_at?.split("T")[0] || "N/A"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}