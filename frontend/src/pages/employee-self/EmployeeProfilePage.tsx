import { useState, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useToast } from "@/components/ui/use-toast";
import { useAuthStore } from "@/stores/authStore";
import { useThemeStore } from "@/stores/themeStore";
import api from "@/lib/api";
import { EmployeeProfileResponse, EmployeeSelfUpdate } from "@/schemas/employee_self_service";
import { EmployeeProfile } from "@/models/employee_self_service";

export function EmployeeProfilePage() {
  const [profile, setProfile] = useState<EmployeeProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { setUser } = useAuthStore();

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const response = await api.get("/api/v1/employee-self/profile");
      setProfile(response.data);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to load employee profile",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (data: EmployeeSelfUpdate) => {
    setUpdating(true);
    try {
      const response = await api.put("/api/v1/employee-self/profile", data);
      setProfile(response.data);
      // Update the auth store user info if relevant fields changed
      if (data.department || data.designation || data.phone_number) {
        setUser(
          user.id,
          user.email,
          data.department || user.full_name,
          user.role,
          user.permissions,
        );
      }
      toast({
        title: "Success",
        description: "Profile updated successfully",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to update profile: " + (error.response?.detail || error.message),
        variant: "destructive",
      });
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <span>Loading employee profile...</span>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">Employee Profile</h2>
      
      {profile ? (
        <form className="space-y-4" onSubmit={e => e.preventDefault()}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Employee ID
              </label>
              <p className="pl-2 border border-gray-300 rounded w-full p-2" readOnly>
                {profile.employee_id}
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Department
              </label>
              <input
                type="text"
                value={profile.department || ""}
                onChange={(e) => {
                  setProfile(prev => ({
                    ...prev,
                    department: e.target.value === "" ? null : e.target.value,
                  }));
                }}
                className="border rounded p-2 w-full"
                placeholder="Department"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Designation
              </label>
              <input
                type="text"
                value={profile.designation || ""}
                onChange={(e) => {
                  setProfile(prev => ({
                    ...prev,
                    designation: e.target.value === "" ? null : e.target.value,
                  }));
                }}
                className="border rounded p-2 w-full"
                placeholder="Job title"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Date of Joining
              </label>
              <input
                type="date"
                value={profile.date_of_joining || ""}
                onChange={(e) => {
                  setProfile(prev => ({
                    ...prev,
                    date_of_joining: e.target.value === "" ? null : e.target.valueAsDate,
                  }));
                }}
                className="border rounded p-2 w-full"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Date of Birth
              </label>
              <input
                type="date"
                value={profile.date_of_birth || ""}
                onChange={(e) => {
                  setProfile(prev => ({
                    ...prev,
                    date_of_birth: e.target.value === "" ? null : e.target.valueAsDate,
                  }));
                }}
                className="border rounded p-2 w-full"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Blood Group
              </label>
              <input
                type="text"
                value={profile.blood_group || ""}
                onChange={(e) => {
                  setProfile(prev => ({
                    ...prev,
                    blood_group: e.target.value === "" ? null : e.target.value,
                  }));
                }}
                className="border rounded p-2 w-full"
                placeholder="e.g., O+"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Marital Status
              </label>
              <input
                type="text"
                value={profile.marital_status || ""}
                onChange={(e) => {
                  setProfile(prev => ({
                    ...prev,
                    marital_status: e.target.value === "" ? null : e.target.value,
                  }));
                }}
                className="border rounded p-2 w-full"
                placeholder="Marital status"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nationality
              </label>
              <input
                type="text"
                value={profile.nationality || ""}
                onChange={(e) => {
                  setProfile(prev => ({
                    ...prev,
                    nationality: e.target.value === "" ? null : e.target.value,
                  }));
                }}
                className="border rounded p-2 w-full"
                placeholder="Nationality"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Phone Number
              </label>
              <input
                type="tel"
                value={profile.phone_number || ""}
                onChange={(e) => {
                  setProfile(prev => ({
                    ...prev,
                    phone_number: e.target.value === "" ? null : e.target.value,
                  }));
                }}
                className="border rounded p-2 w-full"
                placeholder="Phone number"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Emergency Contact Name
              </label>
              <input
                type="text"
                value={profile.emergency_contact_name || ""}
                onChange={(e) => {
                  setProfile(prev => ({
                    ...prev,
                    emergency_contact_name: e.target.value === "" ? null : e.target.value,
                  }));
                }}
                className="border rounded p-2 w-full"
                placeholder="Emergency contact name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Emergency Contact Phone
              </label>
              <input
                type="tel"
                value={profile.emergency_contact_phone || ""}
                onChange={(e) => {
                  setProfile(prev => ({
                    ...prev,
                    emergency_contact_phone: e.target.value === "" ? null : e.target.value,
                  }));
                }}
                className="border rounded p-2 w-full"
                placeholder="Emergency contact phone"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Permanent Address
              </label>
              <textarea
                rows={2}
                value={profile.permanent_address || ""}
                onChange={(e) => {
                  setProfile(prev => ({
                    ...prev,
                    permanent_address: e.target.value === "" ? null : e.target.value,
                  }));
                }}
                className="border rounded p-2 w-full resize-none"
                placeholder="Permanent address"
              /></div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Current Address
              </label>
              <textarea
                rows={2}
                value={profile.current_address || ""}
                onChange={(e) => {
                  setProfile(prev => ({
                    ...prev,
                    current_address: e.target.value === "" ? null : e.target.value,
                  }));
                }}
                className="border rounded p-2 w-full resize-none"
                placeholder="Current address"
              /></div>
          </div>
          
          <button
            type="submit"
            disabled={updating}
            className="w-full py-2 px-4 bg-primary text-white rounded hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            {updating ? "Updating..." : "Save Changes"}
          </button>
        </form>
      ) : (
        <p>Failed to load profile. Please try again.</p>
      )}
    </div>
  );
}