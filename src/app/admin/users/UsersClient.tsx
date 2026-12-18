"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ROLES } from "@/lib/permissions";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { ShieldCheck, ShieldAlert, KeyRound, CheckCircle2, Lock, Trash2, UserPlus } from "lucide-react";
import { resetUserPassword, deleteUser, createAdminUser, updateUserRole } from "@/app/actions/admin-users";
import { toast } from "sonner";

const ROLE_OPTIONS = [
  { value: ROLES.RECEPTIONIST, label: "Desk Admin (Appointments, Customers, Programs, CRM)" },
  { value: ROLES.MANAGER, label: "Manager (Desk + Specialists & Reports)" },
  { value: ROLES.ADMIN, label: "Admin (Full Access except Super Admin Accounting)" },
  { value: ROLES.HR, label: "HR (Applications & Openings)" },
  { value: ROLES.FINANCE, label: "Finance (Payments & Reports)" },
  { value: ROLES.SUPER_ADMIN, label: "Super Admin (Full Access + Accounting)" },
];

export function UsersClient({ initialUsers, currentUserRole }: { initialUsers: any[], currentUserRole: string }) {
  const [users, setUsers] = useState(initialUsers);
  const [searchTerm, setSearchTerm] = useState("");
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [newPassword, setNewPassword] = useState("");
  const [createForm, setCreateForm] = useState({
    name: "",
    email: "",
    password: "",
    role: ROLES.RECEPTIONIST,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.role.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const openResetModal = (user: any) => {
    setSelectedUser(user);
    setNewPassword("");
    setResetModalOpen(true);
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    if (newPassword.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }

    setIsSubmitting(true);
    try {
      await resetUserPassword(selectedUser.id, newPassword);
      toast.success("Password changed successfully.");
      
      // Update local state
      setUsers(users.map(u => u.id === selectedUser.id ? {
        ...u,
        passwordChangedAt: new Date(),
        passwordChangedBy: "SUPER_ADMIN",
        resetRequired: false
      } : u));
      
      setResetModalOpen(false);
    } catch (error: any) {
      toast.error(error.message || "Failed to reset password");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (createForm.password.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await createAdminUser(createForm);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      if (res.user) {
        setUsers([res.user, ...users]);
      }
      toast.success("Admin user created successfully.");
      setAddModalOpen(false);
      setCreateForm({ name: "", email: "", password: "", role: ROLES.RECEPTIONIST });
    } catch (error: any) {
      toast.error(error?.message || "Failed to create user");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      const res = await updateUserRole(userId, newRole);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      setUsers(users.map(u => u.id === userId ? { ...u, role: newRole } : u));
      toast.success("User role updated.");
    } catch (e: any) {
      toast.error(e?.message || "Failed to update role");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this user? This is a permanent action.")) return;
    try {
      const res = await deleteUser(id);
      if (res.error) toast.error(res.error);
      else {
        toast.success("User deleted successfully.");
        setUsers(users.filter(u => u.id !== id));
      }
    } catch (e: any) {
      toast.error(e.message || "Failed to delete user.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 bg-white p-4 rounded-2xl border border-[#F5F5F4] shadow-sm">
        <Input 
          placeholder="Search users..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-md bg-slate-50 border-slate-200"
        />
        {(currentUserRole === ROLES.SUPER_ADMIN || currentUserRole === ROLES.ADMIN) && (
          <Button
            onClick={() => setAddModalOpen(true)}
            className="bg-[#047857] hover:bg-[#065F46] text-white"
          >
            <UserPlus className="w-4 h-4 mr-2" />
            Add Staff / Admin User
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4">
        {filteredUsers.map((user) => (
          <Card key={user.id} className="overflow-hidden border-slate-200 shadow-sm hover:shadow-md transition-all">
            <CardContent className="p-0">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between p-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 font-bold text-xl shrink-0">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg text-slate-900">{user.name}</h3>
                    <p className="text-slate-500 text-sm">{user.email}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="px-2.5 py-1 rounded-md text-[11px] font-bold tracking-wider uppercase bg-primary/10 text-primary">
                        {user.role}
                      </span>
                      {user.specialist && (
                        <span className="px-2.5 py-1 rounded-md text-[11px] font-bold tracking-wider uppercase bg-blue-100 text-blue-700">
                          {user.specialist.category}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-4 md:mt-0 flex flex-col md:items-end gap-3 w-full md:w-auto">
                  <div className="flex flex-col md:items-end text-sm">
                    <div className="flex items-center gap-1.5 text-slate-700">
                      {user.passwordChangedAt ? (
                        <ShieldCheck className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <ShieldAlert className="w-4 h-4 text-amber-500" />
                      )}
                      <span className="font-medium">
                        Password Status: {user.passwordChangedAt ? "Set" : "Not Set"}
                      </span>
                    </div>
                    {user.passwordChangedAt && (
                      <div className="text-slate-500 text-xs mt-1 space-y-0.5 text-left md:text-right">
                        <p>Last Changed: {format(new Date(user.passwordChangedAt), "dd MMM yyyy, h:mm a")}</p>
                        <p>Changed By: <span className="font-medium">{user.passwordChangedBy === "SUPER_ADMIN" ? "Super Admin" : user.passwordChangedBy === "USER" ? "User" : user.passwordChangedBy || "System"}</span></p>
                      </div>
                    )}
                  </div>
                  
                  {(currentUserRole === ROLES.SUPER_ADMIN || currentUserRole === ROLES.ADMIN) && (
                    <div className="flex flex-wrap items-center gap-2 mt-2 w-full md:w-auto">
                      <select
                        value={user.role}
                        onChange={(e) => handleRoleChange(user.id, e.target.value)}
                        aria-label={`Change role for ${user.name}`}
                        className="h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700"
                      >
                        {ROLE_OPTIONS.filter(
                          (opt) => opt.value !== ROLES.SUPER_ADMIN || currentUserRole === ROLES.SUPER_ADMIN || user.role === ROLES.SUPER_ADMIN
                        ).map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.value}
                          </option>
                        ))}
                      </select>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => openResetModal(user)}
                        className="text-slate-700 flex-1 md:flex-none"
                      >
                        <KeyRound className="w-4 h-4 mr-2" /> Change Password
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon"
                        onClick={() => handleDelete(user.id)}
                        className="text-red-400 hover:text-red-600 hover:bg-red-50 flex-shrink-0"
                        title="Delete User"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        {filteredUsers.length === 0 && (
          <div className="text-center py-12 bg-white rounded-2xl border border-slate-200">
            <p className="text-slate-500">No users found.</p>
          </div>
        )}
      </div>

      <Dialog open={resetModalOpen} onOpenChange={setResetModalOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Lock className="w-5 h-5 text-primary" />
              Secure Password Change
            </DialogTitle>
            <DialogDescription>
              Change password for {selectedUser?.name}. This action will be logged.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleResetSubmit} className="space-y-4 pt-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">New Password</label>
              <Input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password (min 8 chars)"
                className="w-full"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setResetModalOpen(false)} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting || newPassword.length < 8}>
                {isSubmitting ? "Changing..." : "Change Password"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ADD STAFF / ADMIN USER MODAL */}
      <Dialog open={addModalOpen} onOpenChange={setAddModalOpen}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-[#047857]" />
              Add Staff / Admin User
            </DialogTitle>
            <DialogDescription>
              Create a new user account with access to appointments, customers, program bookings, and CRM.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateUser} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700">Full Name *</label>
              <Input
                required
                value={createForm.name}
                onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                placeholder="Enter staff name"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700">Login Email *</label>
              <Input
                type="email"
                required
                value={createForm.email}
                onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                placeholder="staff@mylantern.in"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700">Role *</label>
              <select
                value={createForm.role}
                onChange={(e) => setCreateForm({ ...createForm, role: e.target.value })}
                className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
              >
                {ROLE_OPTIONS.filter(
                  (opt) => opt.value !== ROLES.SUPER_ADMIN || currentUserRole === ROLES.SUPER_ADMIN
                ).map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700">Password *</label>
              <Input
                type="password"
                required
                minLength={8}
                value={createForm.password}
                onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                placeholder="Minimum 8 characters"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddModalOpen(false)} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting} className="bg-[#047857] hover:bg-[#065F46] text-white">
                {isSubmitting ? "Creating..." : "Create User"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
