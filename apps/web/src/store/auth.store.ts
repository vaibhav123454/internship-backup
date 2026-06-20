import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

export type UserRole =
  | 'STUDENT'
  | 'CANDIDATE'
  | 'EMPLOYER'
  | 'HIRING_MANAGER'
  | 'RECRUITER'
  | 'INTERVIEWER'
  | 'TPO'
  | 'PLACEMENT_OFFICER'
  | 'INSTITUTE_ADMIN'
  | 'MENTOR'
  | 'ADMIN'
  | 'SUPER_ADMIN'
  | 'SUPPORT'

export interface AuthUser {
  id: string
  email: string
  role: UserRole
  firstName?: string
  lastName?: string
  phone?: string
  avatarUrl?: string
  profileCompletePct?: number
  emailVerified?: boolean
}

interface AuthState {
  user: AuthUser | null
  accessToken: string | null
  refreshToken: string | null
  isAuthenticated: boolean
  isLoading: boolean
  hasHydrated: boolean

  setAuth: (user: AuthUser, accessToken: string, refreshToken: string) => void
  setUser: (user: Partial<AuthUser>) => void
  setAccessToken: (token: string) => void
  clearAuth: () => void
  setLoading: (loading: boolean) => void
  setHasHydrated: (hydrated: boolean) => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: false,
      hasHydrated: false,

      setAuth: (user, accessToken, refreshToken) => {
        if (typeof window !== 'undefined') {
          localStorage.setItem('access_token', accessToken)
          localStorage.setItem('refresh_token', refreshToken)
        }
        set({
          user,
          accessToken,
          refreshToken,
          isAuthenticated: true,
          hasHydrated: true,
        })
      },

      setUser: (partial) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...partial } : null,
        })),

      setAccessToken: (token) => {
        if (typeof window !== 'undefined') localStorage.setItem('access_token', token)
        set({ accessToken: token, isAuthenticated: !!token, hasHydrated: true })
      },

      clearAuth: () => {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('access_token')
          localStorage.removeItem('refresh_token')
        }
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
          hasHydrated: true,
        })
      },

      setLoading: (isLoading) => set({ isLoading }),
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),
    }),
    {
      name: 'ia-auth',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true)
        if (state?.accessToken && typeof window !== 'undefined') {
          localStorage.setItem('access_token', state.accessToken)
          if (state.refreshToken) localStorage.setItem('refresh_token', state.refreshToken)
        }
        if (state?.accessToken) {
          useAuthStore.setState({ isAuthenticated: true })
        }
      },
    }
  )
)
