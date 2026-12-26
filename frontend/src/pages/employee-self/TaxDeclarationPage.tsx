import { useState, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useToast } from "@/components/ui/use-toast";
import api from "@/lib/api";
import { TaxDeclarationEmployeeResponse, TaxDeclarationSubmit } from "@/schemas/employee_self_service";

export function TaxDeclarationPage() {
  const [declarations, setDeclarations] = useState<TaxDeclarationEmployeeResponse[]>([]);
  const [loadingDeclarations, setLoadingDeclarations] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    fetchDeclarations();
  }, []);

  const fetchDeclarations = async () => {
    setLoadingDeclarations(true);
    try {
      const response = await api.get("/api/v1/employee-self/tax-declarations");
      setDeclarations(response.data);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to load tax declarations: " + (error.response?.detail || error.message),
        variant: "destructive",
      });
    } finally {
      setLoadingDeclarations(false);
    }
  };

  const handleSubmitDeclaration = async (data: TaxDeclarationSubmit) => {
    setSubmitting(true);
    try {
      const response = await api.post("/api/v1/employee-self/submit-tax-declaration", data);
      setDeclarations(prev => [response.data, ...prev]);
      toast({
        title: "Success",
        description: "Tax declaration submitted successfully",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to submit tax declaration: " + (error.response?.detail || error.message),
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingDeclarations) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <span>Loading tax declarations...</span>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-3xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">Tax Declarations</h2>
      
      // Tax Declarations List Section
      <div className="mb-6 p-4 bg-gray-50 rounded-lg">
        <h3 className="text-lg font-medium mb-4">Tax Declarations History</h3>
        {declarations.length === 0 ? (
          <p className="text-gray-500">No tax declarations found. Declarations will appear here after submission.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-gray-200 rounded-lg overflow-hidden">
              <thead>
                <tr className="border-b border-gray-300 bg-gray-50">
                  <th className="p-3 text-left text-sm font-medium text-gray-700">Financial Year</th>
                  <th className="p-3 text-left text-sm font-medium text-gray-700">Section 80C</th>
                  <th className="p-3 text-left text-sm font-medium text-gray-700">Section 80D</th>
                  <th className="p-3 text-left text-sm font-medium text-gray-700">Section 80TTB</th>
                  <th className="p-3 text-left text-sm font-medium text-gray-700">Home Loan Interest</th>
                  <th className="p-3 text-left text-sm font-medium text-gray-700">Other Deductions</th>
                  <th className="p-3 text-left text-sm font-medium text-gray-700">Taxable Income</th>
                  <th className="p-3 text-left text-sm font-medium text-gray-700">Tax Deducted</th>
                  <th className="p-3 text-left text-sm font-medium text-gray-700">Status</th>
                </tr>
              </thead>
              <tbody>
                {declarations.map((dec) => (
                  <tr key={dec.id} className="hover:bg-gray-50">
                    <td className="p-3 text-sm font-medium text-gray-700">{dec.financial_year}</td>
                    <td className="p-3 text-right text-sm font-medium text-gray-800">₹{dec.section_80c.toLocaleString()}</td>
                    <td className="p-3 text-right text-sm font-medium text-gray-800">₹{dec.section_80d.toLocaleString()}</td>
                    <td className="p-3 text-right text-sm font-medium text-gray-800">₹{dec.section_80ttb.toLocaleString()}</td>
                    <td className="p-3 text-right text-sm font-medium text-gray-800">₹{dec.home_loan_interest.toLocaleString()}</td>
                    <td className="p-3 text-right text-sm font-medium text-gray-800">₹{dec.other_deductions.toLocaleString()}</td>
                    <td className="p-3 text-right text-sm font-medium text-gray-800">₹{dec.total_taxable_income.toLocaleString()}</td>
                    <td className="p-3 text-right text-sm font-medium text-gray-800">₹{dec.total_tax_deducted.toLocaleString()}</td>
                    <td className="p-3 text-sm text-gray-500">{dec.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      
      // Tax Declaration Form Section
      <div className="mb-6 p-4 bg-white rounded-lg shadow-sm">
        <h3 className="text-lg font-medium mb-4">Submit Tax Declaration</h3>
        
        <form
          onSubmit={e => {
            e.preventDefault();
            const financialYear = (e.target as any).financial_year.value;
            const section80c = parseFloat((e.target as any).section_80c.value);
            const section80d = parseFloat((e.target as any).section_80d.value);
            const section80ttb = parseFloat((e.target as any).section_80ttb.value);
            const homeLoanInterest = parseFloat((e.target as any).home_loan_interest.value);
            const otherDeductions = parseFloat((e.target as any).other_deductions.value);
            
            if (financialYear) {
              handleSubmitDeclaration({
                financial_year: financialYear,
                section_80c: isNaN(section80c) ? 0 : section80c,
                section_80d: isNaN(section80d) ? 0 : section80d,
                section_80ttb: isNaN(section80ttb) ? 0 : section80ttb,
                home_loan_interest: isNaN(homeLoanInterest) ? 0 : homeLoanInterest,
                other_deductions: isNaN(otherDeductions) ? 0 : otherDeductions,
                submit: true,
              });
            } else {
              toast({
                title: "Error",
                description: "Please enter the financial year",
                variant: "destructive",
              });
            }
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Financial Year</label>
              <input
                type="text"
                name="financial_year"
                value={""}
                onChange={(e) => {
                  // Value is handled on submit
                }}
                className="border rounded p-2 w-full"
                placeholder="e.g., 2024-25"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Section 80C (₹)</label>
              <input
                type="number"
                name="section_80c"
                min="0"
                step="100"
                className="border rounded p-2 w-full"
                placeholder="Investments under 80C"
              /></div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Section 80D (₹)</label>
              <input
                type="number"
                name="section_80d"
                min="0"
                step="100"
                className="border rounded p-2 w-full"
                placeholder="Investments under 80D"
              /></div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Section 80TTB (₹)</label>
              <input
                type="number"
                name="section_80ttb"
                min="0"
                step="100"
                className="border rounded p-2 w-full"
                placeholder="Interest on savings"
              /></div>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Home Loan Interest (₹)</label>
              <input
                type="number"
                name="home_loan_interest"
                min="0"
                step="100"
                className="border rounded p-2 w-full"
                placeholder="Home loan interest amount"
              /></div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Other Deductions (₹)</label>
              <input
                type="number"
                name="other_deductions"
                min="0"
                step="100"
                className="border rounded p-2 w-full"
                placeholder="Other deductible amounts"
              /></div>
          </div>
          
          <div className="mt-4">
            <button
              type="submit"
              className="w-full py-2 px-4 bg-primary text-white rounded hover:bg-primary/90 transition-colors disabled:opacity-50"
              disabled={submitting}
            >
              {submitting ? "Submitting..." : "Submit Declaration"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}