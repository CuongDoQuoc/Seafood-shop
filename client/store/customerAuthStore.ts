import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Customer } from "@/lib/types";

interface CustomerAuthState {
  token: string | null;
  customer: Customer | null;
  setAuth: (token: string, customer: Customer) => void;
  updateCustomer: (customer: Partial<Customer>) => void;
  logout: () => void;
}

export const useCustomerAuthStore = create<CustomerAuthState>()(
  persist(
    (set) => ({
      token: null,
      customer: null,
      setAuth: (token, customer) => set({ token, customer }),
      updateCustomer: (patch) =>
        set((state) => ({
          customer: state.customer ? { ...state.customer, ...patch } : state.customer,
        })),
      logout: () => set({ token: null, customer: null }),
    }),
    {
      name: "seafood-customer-auth",
      partialize: (state) => ({ token: state.token, customer: state.customer }),
    }
  )
);
