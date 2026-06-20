'use client'

export const dynamic = 'force-dynamic'

import { Suspense, useState, useRef } from 'react'
import { useSearchParams } from 'next/navigation'
import { motion } from 'framer-motion'
import { MailCheck, Loader2 } from 'lucide-react'
import { Logo } from '@/components/shared/logo'
import { useVerifyEmail } from '@/hooks/use-auth'
import { apiClient } from '@/lib/api'
import { toast } from 'sonner'

function VerifyEmailPageInner() {
  const searchParams = useSearchParams()
  const email = searchParams.get('email') ?? ''
  const userId = searchParams.get('userId') ?? ''
  const [code, setCode] = useState(['', '', '', '', '', ''])
  const [resending, setResending] = useState(false)
  const inputs = useRef<(HTMLInputElement | null)[]>([])
  const verify = useVerifyEmail()

  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return
    const next = [...code]
    next[index] = value.slice(-1)
    setCode(next)
    if (value && index < 5) {
      inputs.current[index + 1]?.focus()
    }
    if (next.every((d) => d !== '') && next.join('').length === 6) {
      verify.mutate({ userId, code: next.join('') })
    }
  }

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputs.current[index - 1]?.focus()
    }
  }

  const resend = async () => {
    try {
      setResending(true)
      await apiClient.post('/auth/resend-verification', { email })
      toast.success('Verification code resent')
    } catch {
      toast.error('Failed to resend code')
    } finally {
      setResending(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white rounded-2xl shadow-card p-10 text-center"
      >
        <div className="flex justify-center mb-6">
          <Logo size="md" />
        </div>

        <div className="w-16 h-16 bg-[#C41E3A]/10 rounded-2xl flex items-center justify-center mx-auto mb-6">
          <MailCheck className="w-8 h-8 text-[#C41E3A]" />
        </div>

        <h1 className="text-2xl font-bold text-gray-900 mb-2">Verify your email</h1>
        <p className="text-gray-500 text-sm mb-8">
          We sent a 6-digit code to <strong className="text-gray-700">{email}</strong>
        </p>

        <div className="flex gap-3 justify-center mb-8">
          {code.map((digit, i) => (
            <input
              key={i}
              ref={(el) => { inputs.current[i] = el }}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              className="w-12 h-14 text-center text-xl font-bold border-2 border-gray-200 rounded-xl focus:border-[#C41E3A] focus:ring-2 focus:ring-[#C41E3A]/20 outline-none transition-all"
            />
          ))}
        </div>

        {verify.isPending && (
          <div className="flex items-center justify-center gap-2 text-gray-500 mb-4">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-sm">Verifying...</span>
          </div>
        )}

        <p className="text-sm text-gray-500">
          Didn't receive it?{' '}
          <button
            onClick={resend}
            disabled={resending}
            className="text-[#C41E3A] font-medium hover:underline disabled:opacity-50"
          >
            {resending ? 'Resending...' : 'Resend code'}
          </button>
        </p>
      </motion.div>
    </div>
  )
}

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyEmailPageInner />
    </Suspense>
  )
}
