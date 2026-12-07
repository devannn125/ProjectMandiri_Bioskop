import { useState, type FormEvent } from "react"
import { Link, useNavigate, useSearchParams } from "react-router"
import { MailCheck } from "lucide-react"
import { toast } from "sonner"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { api, errorMessage } from "@/lib/api"
import { AuthCard } from "./auth-card"

const backToLogin = (
  <Link to="/login" className="font-medium text-foreground underline-offset-4 hover:underline">
    Kembali ke halaman masuk
  </Link>
)

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("")
  const [sent, setSent] = useState("")
  const [error, setError] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError("")
    setSubmitting(true)
    try {
      const res = await api.post<{ message: string }>("/auth/forgot-password", { email })
      setSent(res.data.message)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthCard title="Lupa password" description="Kami akan mengirim link untuk membuat password baru" footer={backToLogin}>
      {sent ? (
        <Alert>
          <MailCheck />
          <AlertTitle>Cek email Anda</AlertTitle>
          <AlertDescription>
            {sent} (Mode development: email tersimpan di <code>backend/storage/logs/laravel.log</code>.)
          </AlertDescription>
        </Alert>
      ) : (
        <form onSubmit={onSubmit}>
          <FieldGroup>
            <Field data-invalid={!!error}>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              {error && <FieldError>{error}</FieldError>}
            </Field>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting && <Spinner />} Kirim link reset
            </Button>
          </FieldGroup>
        </form>
      )}
    </AuthCard>
  )
}

export function ResetPasswordPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [password, setPassword] = useState("")
  const [confirmation, setConfirmation] = useState("")
  const [error, setError] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError("")
    setSubmitting(true)
    try {
      const res = await api.post<{ message: string }>("/auth/reset-password", {
        token: params.get("token"),
        email: params.get("email"),
        password,
        password_confirmation: confirmation,
      })
      toast.success(res.data.message)
      navigate("/login")
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthCard title="Buat password baru" description={params.get("email") ?? ""} footer={backToLogin}>
      <form onSubmit={onSubmit}>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="password">Password baru</FieldLabel>
            <Input id="password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </Field>
          <Field data-invalid={!!error}>
            <FieldLabel htmlFor="confirmation">Konfirmasi password</FieldLabel>
            <Input id="confirmation" type="password" autoComplete="new-password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} required />
            {error && <FieldError>{error}</FieldError>}
          </Field>
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting && <Spinner />} Simpan password
          </Button>
        </FieldGroup>
      </form>
    </AuthCard>
  )
}
