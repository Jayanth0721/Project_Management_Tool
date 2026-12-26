import { useState, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useToast } from "@/components/ui/use-toast";
import api from "@/lib/api";
import { PayslipSummary } from "@/schemas/employee_self_service";

export function PayslipHistoryPage() {
  const [payslips, setPayslips] = useState<PayslipSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    fetchPayslips();
  }, []);

  const fetchPayslips = async () => {
    setLoading(true);
    try {
      const response = await api.get("/api/v1/employee-self/payslips");
      setPayslips(response.data);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to load payslips: " + (error.response?.detail || error.message),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const downloadPayslip = async (payslipId: string) => {
    try {
      const response = await api.get(`/api/v1/employee-self/payslips/${payslipId}`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `payslip-${payslipId}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      toast({
        title: "Success",
        description: "Payslip downloaded successfully",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to download payslip: " + (error.response?.detail || error.message),
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <span>Loading payslips...</span>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-3xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">Payslip History</h2>
      
      {payslips.length === 0 ? (
        <p className="text-gray-500 mb-6">No payslips found. Payslips will appear here after payroll processing.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse border border-gray-200 rounded-lg overflow-hidden">
            <thead>
              <tr className="border-b border-gray-300 bg-gray-50">
                <th className="p-3 text-left text-sm font-medium text-gray-700">Financial Year</th>
                <th className="p-3 text-left text-sm font-medium text-gray-700">Period</th>
                <th className="p-3 text-left text-sm font-medium text-gray-700">Gross Pay</th>
                <th className="p-3 text-left text-sm font-medium text-gray-700">Net Pay</th>
                <th className="p-3 text-left text-sm font-medium text-gray-700">Status</th>
                <th className="p-3 text-left text-sm font-medium text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {payslips.map((payslip) => (
                <tr key={payslip.id} className="hover:bg-gray-50">
                  <td className="p-3 text-sm font-medium text-gray-700">{payslip.financial_year}</td>
                  <td className="p-3 text-sm text-gray-500">
                    {payslip.period_start.toLocaleDateString()} - {payslip.period_end.toLocaleDateString()}
                  </td>
                  <td className="p-3 text-right text-sm font-medium text-gray-800">₹{payslip.gross_pay.toLocaleString()}</td>
                  <td className="p-3 text-right text-sm font-medium text-gray-800">₹{payslip.net_pay.toLocaleString()}</td>
                  <td className="p-3 text-sm text-gray-500">{payslip.status}</td>
                  <td className="p-3">
                    <button
                      onClick={() => downloadPayslip(payslip.id)}
                      className="text-primary hover:text-primary/90 text-sm font-medium"
                    >
                      Download
                    </button>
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