import { connection } from "next/server"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"

type Post = { id: number; title: string; body: string }

export default async function BlogList() {
  await connection() // load at request time, not at build time (you have cacheComponents: true)
  await new Promise((r) => setTimeout(r, 1000)) // artificial 2-second delay so the skeleton is visible

  const res = await fetch("https://jsonplaceholder.typicode.com/posts?_limit=1")
  const posts: Post[] = await res.json()

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((post) => (
        <Card key={post.id}>
          <CardHeader>
            <CardTitle>{post.title}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">{post.body}</CardContent>
        </Card>
      ))}
    </div>
  )
}