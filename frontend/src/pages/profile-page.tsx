import { useState, type FormEvent } from "react"
import { toast } from "sonner"
import { PageContainer } from "@/components/layout/public-layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { useAuth } from "@/hooks/use-auth"
import { api, errorMessage, fieldErrors } from "@/lib/api"
import type { User } from "@/types"

export default function ProfilePage() {
  const { user, setUser } = useAuth()
  const [profile, setProfile] = useState({ name: user!.name, email: user!.email, phone: user!.phone ?? "" })
  const [passwords, setPasswords] = useState({ current_password: "", password: "", password_confirmation: "" })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState<"profile" | "password" | null>(null)

  const submit = async (kind: "profile" | "password", e: FormEvent) => {
    e.preventDefault()
    setErrors({})
    setSaving(kind)
    try {
      const body = kind === "profile" ? profile : { ...profile, ...passwords }
      const res = await api.put<User>("/me", body)
      setUser(res.data)
      toast.success(kind === "profile" ? "Profil diperbarui." : "Password berhasil diubah.")
      if (kind === "password") setPasswords({ current_password: "", password: "", password_confirmation: "" })
    } catch (err) {
      const fe = fieldErrors(err)
      setErrors(Object.keys(fe).length ? fe : { form: errorMessage(err) })
    } finally {
      setSaving(null)
    }
  }

  const input = <T extends Record<string, string>>(state: T, setState: (v: T) => void, key: keyof T & string, label: string, type = "text") => (
    <Field data-invalid={!!errors[key]}>
      <FieldLabel htmlFor={key}>{label}</FieldLabel>
      <Input id={key} type={type} value={state[key]} onChange={(e) => setState({ ...state, [key]: e.target.value })} aria-invalid={!!errors[key]} />
      {errors[key] && <FieldError>{errors[key]}</FieldError>}
    </Field>
  )

  return (
    <PageContainer className="max-w-2xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">Profil</h1>
        <p className="text-muted-foreground">Kelola informasi akun Anda.</p>
      </div>

      <Card>
        <form onSubmit={(e) => submit("profile", e)}>
          <CardHeader>
            <CardTitle>Informasi pribadi</CardTitle>
            <CardDescription>Email digunakan untuk mengirim e-ticket.</CardDescription>
          </CardHeader>
          <CardContent className="py-6">
            <FieldGroup>
              {input(profile, setProfile, "name", "Nama lengkap")}
              {input(profile, setProfile, "email", "Email", "email")}
              {input(profile, setProfile, "phone", "Nomor HP", "tel")}
            </FieldGroup>
          </CardContent>
          <CardFooter className="justify-end border-t pt-4">
            <Button type="submit" disabled={saving !== null}>
              {saving === "profile" && <Spinner />} Simpan perubahan
            </Button>
          </CardFooter>
        </form>
      </Card>

      <Card>
        <form onSubmit={(e) => submit("password", e)}>
          <CardHeader>
            <CardTitle>Ubah password</CardTitle>
            <CardDescription>Gunakan minimal 8 karakter.</CardDescription>
          </CardHeader>
          <CardContent className="py-6">
            <FieldGroup>
              {input(passwords, setPasswords, "current_password", "Password saat ini", "password")}
              {input(passwords, setPasswords, "password", "Password baru", "password")}
              {input(passwords, setPasswords, "password_confirmation", "Konfirmasi password baru", "password")}
              {errors.form && <FieldError>{errors.form}</FieldError>}
            </FieldGroup>
          </CardContent>
          <CardFooter className="justify-end border-t pt-4">
            <Button type="submit" disabled={saving !== null || !passwords.password}>
              {saving === "password" && <Spinner />} Ubah password
            </Button>
          </CardFooter>
        </form>
      </Card>
    </PageContainer>
  )
}
