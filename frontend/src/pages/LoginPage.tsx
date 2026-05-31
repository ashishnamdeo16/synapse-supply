import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Logo } from '@/components/brand/Logo'
import { NetworkBackground } from '@/components/brand/NetworkBackground'

export default function LoginPage() {
  const [isSignUp, setIsSignUp] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { signIn, signUp, isConfigured } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (isSignUp) {
        await signUp(email, password, fullName)
      } else {
        await signIn(email, password)
      }
      navigate('/dashboard')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed')
    } finally {
      setLoading(false)
    }
  }

  if (!isConfigured) {
    return (
      <div className="relative flex min-h-screen items-center justify-center p-4">
        <NetworkBackground nodeCount={30} opacity={0.2} />
        <Card className="relative z-10 w-full max-w-md border-[var(--color-border)] bg-[var(--color-card)]/90 backdrop-blur-sm">
          <CardHeader>
            <CardTitle>Configuration Required</CardTitle>
            <CardDescription>
              Copy frontend/.env.example to .env and set your Supabase credentials.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center p-4">
      <NetworkBackground nodeCount={35} opacity={0.25} />
      <div className="bg-radial-glow pointer-events-none absolute inset-0" />

      <div className="relative z-10 w-full max-w-md">
        <div className="mb-8 flex flex-col items-center">
          <Logo size="lg" />
          <p className="mt-4 text-sm text-[var(--color-muted-foreground)]">
            {isSignUp ? 'Create your enterprise account' : 'Sign in to your workspace'}
          </p>
        </div>

        <Card className="border-[var(--color-border)] bg-[var(--color-card)]/90 backdrop-blur-sm glow-green-sm">
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              {isSignUp && (
                <div className="space-y-2">
                  <Label htmlFor="fullName">Full Name</Label>
                  <Input
                    id="fullName"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="John Doe"
                  />
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  minLength={6}
                />
              </div>

              {error && (
                <p className="text-sm text-[var(--color-destructive)]">{error}</p>
              )}

              <Button type="submit" className="w-full glow-green-sm" disabled={loading}>
                {loading ? 'Please wait...' : isSignUp ? 'Create Account' : 'Sign In'}
              </Button>
            </form>

            <div className="mt-4 text-center text-sm">
              {isSignUp ? (
                <p>
                  Already have an account?{' '}
                  <button onClick={() => setIsSignUp(false)} className="text-[var(--color-primary)] hover:underline">
                    Sign in
                  </button>
                </p>
              ) : (
                <p>
                  Don't have an account?{' '}
                  <button onClick={() => setIsSignUp(true)} className="text-[var(--color-primary)] hover:underline">
                    Sign up
                  </button>
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <p className="mt-4 text-center text-sm text-[var(--color-muted-foreground)]">
          <Link to="/" className="hover:text-[var(--color-primary)] transition-colors">← Back to home</Link>
        </p>
      </div>
    </div>
  )
}
