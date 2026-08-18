import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Employee } from "@/lib/types";

interface StaffAuthState {
  token: string | null;
  employee: Employee | null;
  setAuth: (token: string, employee: Employee) => void;
  logout: () => void;
}

export const useStaffAuthStore = create<StaffAuthState>()(
  persist(
    (set) => ({
      token: null,
      employee: null,
      setAuth: (token, employee) => set({ token, employee }),
      logout: () => set({ token: null, employee: null }),
    }),
    {
      name: "seafood-staff-auth",
      partialize: (state) => ({ token: state.token, employee: state.employee }),
    }
  )
);
