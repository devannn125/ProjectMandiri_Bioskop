import { useState, type FormEvent } from "react"
import { Link, useNavigate, useSearchParams } from "react-router"
import { Info } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { useAuth } from "@/hooks/use-auth"
import { errorMessage } from "@/lib/api"
import { AuthCard } from "./auth-card"

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError("")
    setSubmitting(true)
    try {
      const user = await login(email, password)
      const redirect = params.get("redirect")
      navigate(redirect && redirect.startsWith("/") ? redirect : user.role === "admin" ? "/admin" : "/", { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const fillDemo = (type: "user" | "admin") => {
    setEmail(`${type}@bioskop.test`)
    setPassword("password")
  }

  return (
    <AuthCard
      title="Masuk ke akun Anda"
      description="Masukkan email dan password untuk melanjutkan"
      footer={
        <>
          Belum punya akun?{" "}
          <Link to={`/register${params.get("redirect") ? `?redirect=${encodeURIComponent(params.get("redirect")!)}` : ""}`} className="font-medium text-foreground underline-offset-4 hover:underline">
            Daftar sekarang
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit}>
        <FieldGroup>
          <Field data-invalid={!!error}>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <Input id="email" type="email" autoComplete="email" placeholder="nama@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required aria-invalid={!!error} />
          </Field>
          <Field data-invalid={!!error}>
            <div className="flex items-center">
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <Link to="/forgot-password" className="ml-auto text-sm text-muted-foreground underline-offset-4 hover:underline">
                Lupa password?
              </Link>
            </div>
            <Input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required aria-invalid={!!error} />
            {error && <FieldError>{error}</FieldError>}
          </Field>
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting && <Spinner />} Masuk
          </Button>
        </FieldGroup>
      </form>

      <Alert className="mt-6">
        <Info />
        <AlertDescription className="text-xs">
          Akun demo:{" "}
          <button type="button" className="font-medium text-foreground underline underline-offset-2" onClick={() => fillDemo("user")}>
            pemirsa
          </button>{" "}
          atau{" "}
          <button type="button" className="font-medium text-foreground underline underline-offset-2" onClick={() => fillDemo("admin")}>
            admin
          </button>{" "}
          (password: <code>password</code>)
        </AlertDescription>
      </Alert>
    </AuthCard>
  )
}
