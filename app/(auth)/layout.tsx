import type { ReactNode } from 'react'

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className='flex flex-col flex-1 items-center justify-center'>
      {children}
    </main>
  )
}