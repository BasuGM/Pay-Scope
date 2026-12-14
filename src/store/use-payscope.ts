"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { resolveCompensation, type CompensationDraft } from "@/lib/finance/compensation";
import type { CareerEvent } from "@/lib/finance/career";
import { restoreState, sampleState, type AppState, type OfferState } from "./schema";

type ProfilePatch = Partial<CompensationDraft>;

interface Actions {
  setTheme: (theme: AppState["theme"]) => void;
  setPeriod: (period: AppState["period"]) => void;
  patchProfile: (patch: ProfilePatch) => void;
  setEntryMode: (mode: CompensationDraft["entryMode"]) => void;
  patchTax: (patch: Partial<AppState["tax"]>) => void;
  setIncomeOverride: (paise: number | null) => void;
  patchCategory: (id: string, patch: Partial<AppState["expenses"][number]>) => void;
  addCategory: (kind: "spend" | "save") => void;
  removeCategory: (id: string) => void;
  useSavingsInWealth: () => void;
  patchWealth: (patch: Partial<AppState["wealth"]>) => void;
  patchCareer: (patch: Partial<AppState["career"]>) => void;
  addCareerEvent: (event: CareerEvent) => void;
  removeCareerEvent: (id: string) => void;
  patchOffer: (id: string, patch: Partial<OfferState>) => void;
  patchOfferDraft: (id: string, patch: ProfilePatch) => void;
  addOffer: () => void;
  removeOffer: (id: string) => void;
  cloneOffer: (id: string) => void;
  applyOffer: (id: string) => void;
  useProfileCtc: () => void;
  resetAll: () => void;
}

const memory = {
  getItem: () => null,
  setItem: () => undefined,
  removeItem: () => undefined,
};

function storage() {
  try {
    const key = "__payscope_probe__";
    localStorage.setItem(key, "1");
    localStorage.removeItem(key);
    return localStorage;
  } catch {
    return memory;
  }
}

const payrollKeys = ["employeePfPaise", "professionalTaxPaise", "otherPayrollPaise"] as const;

export const usePayScope = create<AppState & Actions>()(
  persist(
    (set, get) => ({
      ...sampleState(),
      setTheme: (theme) => set({ theme }),
      setPeriod: (period) => set({ period }),
      patchProfile: (patch) =>
        set((state) => ({
          origin: "custom",
          profile: {
            ...state.profile,
            ...patch,
            payrollCustom: payrollKeys.some((key) => key in patch) ? true : state.profile.payrollCustom,
          },
        })),
      setEntryMode: (mode) => {
        const current = resolveCompensation(get().profile);
        if (!current.ok) {
          set({ origin: "custom", profile: { ...get().profile, entryMode: mode } });
          return;
        }
        if (mode === "explicit") {
          set({
            origin: "custom",
            profile: {
              ...get().profile,
              entryMode: "explicit",
              annualCtcPaise: current.contractedCtcPaise,
              basicPaise: current.basicPaise,
              hraPaise: current.hraPaise,
              otherCashPaise: current.otherCashPaise,
              employerPfPaise: current.employerPfPaise,
              gratuityPaise: current.gratuityPaise,
              employeePfPaise: current.employeePfPaise,
              variableBonusPaise: current.variableBonusPaise,
              otherNonCashPaise: current.otherNonCashPaise,
            },
          });
          return;
        }
        set({
          origin: "custom",
          profile: { ...get().profile, entryMode: "preset", annualCtcPaise: current.contractedCtcPaise },
        });
      },
      patchTax: (patch) => set((state) => ({ origin: "custom", tax: { ...state.tax, ...patch } })),
      setIncomeOverride: (incomeOverridePaise) => set({ origin: "custom", incomeOverridePaise }),
      patchCategory: (id, patch) =>
        set((state) => ({
          origin: "custom",
          expenses: state.expenses.map((item) => (item.id === id ? { ...item, ...patch } : item)),
        })),
      addCategory: (kind) =>
        set((state) => ({
          origin: "custom",
          expenses: [
            ...state.expenses,
            { id: crypto.randomUUID(), name: kind === "save" ? "New savings" : "New spending", kind, monthlyPaise: 0 },
          ],
        })),
      removeCategory: (id) =>
        set((state) => ({ origin: "custom", expenses: state.expenses.filter((item) => item.id !== id) })),
      useSavingsInWealth: () => {
        const planned = get().expenses.filter((item) => item.kind === "save").reduce((sum, item) => sum + item.monthlyPaise, 0);
        set((state) => ({ wealth: { ...state.wealth, savingsSource: "linked", monthlyPaise: planned } }));
      },
      patchWealth: (patch) =>
        set((state) => ({
          wealth: {
            ...state.wealth,
            ...patch,
            savingsSource: "monthlyPaise" in patch ? "custom" : patch.savingsSource ?? state.wealth.savingsSource,
          },
        })),
      patchCareer: (patch) => set((state) => ({ career: { ...state.career, ...patch } })),
      addCareerEvent: (event) =>
        set((state) => ({ career: { ...state.career, events: [...state.career.events, event].slice(0, 12) } })),
      removeCareerEvent: (id) =>
        set((state) => ({ career: { ...state.career, events: state.career.events.filter((event) => event.id !== id) } })),
      patchOffer: (id, patch) =>
        set((state) => ({
          offers: state.offers.map((offer) => (offer.id === id ? { ...offer, ...patch } : offer)),
        })),
      patchOfferDraft: (id, patch) =>
        set((state) => ({
          offers: state.offers.map((offer) =>
            offer.id === id ? { ...offer, draft: { ...offer.draft, ...patch, entryMode: "explicit" } } : offer,
          ),
        })),
      addOffer: () =>
        set((state) => {
          if (state.offers.length >= 3) return state;
          const source = state.offers[state.offers.length - 1];
          return {
            offers: [
              ...state.offers,
              {
                ...source,
                id: crypto.randomUUID(),
                name: "New offer",
                draft: { ...source.draft },
              },
            ],
          };
        }),
      removeOffer: (id) =>
        set((state) => (state.offers.length <= 2 ? state : { offers: state.offers.filter((offer) => offer.id !== id) })),
      cloneOffer: (id) =>
        set((state) => {
          if (state.offers.length >= 3) return state;
          const source = state.offers.find((offer) => offer.id === id);
          if (!source) return state;
          return { offers: [...state.offers, { ...source, id: crypto.randomUUID(), name: `${source.name} copy`, draft: { ...source.draft } }] };
        }),
      applyOffer: (id) => {
        const offer = get().offers.find((item) => item.id === id);
        if (!offer) return;
        const resolved = resolveCompensation(offer.draft);
        if (!resolved.ok) return;
        set({
          origin: "custom",
          profile: {
            ...offer.draft,
            entryMode: "explicit",
            annualCtcPaise: resolved.contractedCtcPaise,
            basicPaise: resolved.basicPaise,
            hraPaise: resolved.hraPaise,
            otherCashPaise: resolved.otherCashPaise,
            employerPfPaise: resolved.employerPfPaise,
            gratuityPaise: resolved.gratuityPaise,
            employeePfPaise: resolved.employeePfPaise,
          },
        });
      },
      useProfileCtc: () => {
        const resolved = resolveCompensation(get().profile);
        if (!resolved.ok) return;
        set((state) => ({ career: { ...state.career, startingPaise: resolved.contractedCtcPaise } }));
      },
      resetAll: () => set(sampleState()),
    }),
    {
      name: "payscope",
      version: 1,
      skipHydration: true,
      storage: createJSONStorage(() => storage()),
      partialize: (state) => {
        const data: AppState = {
          version: 1,
          origin: state.origin,
          theme: state.theme,
          period: state.period,
          profile: state.profile,
          tax: state.tax,
          expenses: state.expenses,
          incomeOverridePaise: state.incomeOverridePaise,
          offers: state.offers,
          career: state.career,
          wealth: state.wealth,
        };
        return data;
      },
      merge: (persisted, current) => ({ ...current, ...restoreState(persisted) }),
    },
  ),
);

export function clearStoredProfile(): void {
  usePayScope.persist.clearStorage();
  usePayScope.setState(sampleState());
}
