import { Sparkles } from 'lucide-react'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen relative flex items-center justify-center overflow-hidden p-4 bg-gradient-to-br from-emerald-50 via-white to-teal-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">

      {/* Animated background blobs */}
      <div className="auth-blob-1 absolute -top-[20%] -left-[10%] w-[600px] h-[600px] rounded-full bg-gradient-to-br from-emerald-300/35 to-teal-200/20 blur-[110px] pointer-events-none dark:from-emerald-800/25 dark:to-teal-700/15" />
      <div className="auth-blob-2 absolute -bottom-[25%] -right-[10%] w-[700px] h-[700px] rounded-full bg-gradient-to-br from-green-300/30 to-emerald-400/20 blur-[110px] pointer-events-none dark:from-green-800/20 dark:to-emerald-700/15" />
      <div className="auth-blob-3 absolute top-[35%] right-[15%] w-[380px] h-[380px] rounded-full bg-teal-300/15 blur-[90px] pointer-events-none dark:bg-teal-700/10" />

      <div className="relative w-full max-w-md">

        {/* Logo area */}
        <div className="text-center mb-10 animate-in fade-in slide-in-from-top-5 duration-700">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-[22px] bg-gradient-to-br from-emerald-500 to-green-600 shadow-2xl shadow-emerald-500/35 mb-5 ring-4 ring-white dark:ring-gray-900 ring-offset-0">
            <Sparkles className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-3xl font-black tracking-tight text-gray-900 dark:text-white">
            Paykar{' '}
            <span className="bg-gradient-to-r from-emerald-500 to-teal-500 bg-clip-text text-transparent">
              ILM
            </span>
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1.5 text-sm font-medium">
            Корпоративная система обучения
          </p>
        </div>

        <div className="animate-in fade-in slide-in-from-bottom-6 duration-700 delay-150">
          {children}
        </div>

      </div>
    </div>
  )
}
