import { Suspense } from 'react'
import BlogList from '@/components/BlogList'
import { BlogListSkeleton } from '@/components/BlogListSkeleton'

export default function BlogPage() {
  return (
    <div className="flex flex-1 flex-col gap-6 mx-auto w-full max-w-6xl px-6 py-10">
        <header>
            <h1 className="text-2xl font-bold">Welcome to the Blog</h1>
            <p className="text-muted-foreground">Read the latest posts below.</p>
        </header>
        <section>
            <Suspense fallback={<BlogListSkeleton />}>
            <BlogList />
            </Suspense>
        </section>
    </div>
  )
}