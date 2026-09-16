'use client'

import React, { useState, useTransition, useRef } from 'react'
import Link from 'next/link'
import { 
  ArrowLeft, 
  User, 
  Camera, 
  Lock, 
  CheckCircle2, 
  AlertCircle, 
  Target, 
  Scale, 
  Ruler, 
  Phone, 
  Mail, 
  KeyRound,
  ClipboardList,
  ArrowRight,
  Eye,
  EyeOff
} from 'lucide-react'
import { updatePatientProfileAction, updatePatientPasswordAction } from '@/app/(app)/paciente/perfil/actions'

export type PatientProfileData = {
  fullName: string
  email: string
  whatsapp: string
  goal: string
  currentWeight?: number
  usualWeight?: number
  height?: number
  avatarUrl?: string
  anamneseCompleted: boolean
}

export function PatientProfileManager({ initialData }: { initialData: PatientProfileData }) {
  // Profile form state
  const [fullName, setFullName] = useState(initialData.fullName)
  const [whatsapp, setWhatsapp] = useState(initialData.whatsapp)
  const [goal, setGoal] = useState(initialData.goal)
  const [currentWeight, setCurrentWeight] = useState(initialData.currentWeight?.toString() || '')
  const [usualWeight, setUsualWeight] = useState(initialData.usualWeight?.toString() || '')
  const [height, setHeight] = useState(initialData.height?.toString() || '')
  const [avatarPreview, setAvatarPreview] = useState<string | null>(initialData.avatarUrl || null)
  const [avatarDataUrl, setAvatarDataUrl] = useState<string | undefined>(undefined)

  // Status messages for profile
  const [profileMessage, setProfileMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [profilePending, startProfileTransition] = useTransition()

  // Password form state
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [passwordMessage, setPasswordMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [passwordPending, startPasswordTransition] = useTransition()

  const fileInputRef = useRef<HTMLInputElement>(null)

  // Handle avatar file selection
  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setProfileMessage({ type: 'error', text: 'Selecione um arquivo de imagem válido (JPG, PNG ou WebP).' })
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setProfileMessage({ type: 'error', text: 'A imagem deve ter no máximo 5MB.' })
      return
    }

    const reader = new FileReader()
    reader.onloadend = () => {
      const result = reader.result as string
      setAvatarPreview(result)
      setAvatarDataUrl(result)
    }
    reader.readAsDataURL(file)
  }

  // Handle profile form submit
  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setProfileMessage(null)

    startProfileTransition(async () => {
      try {
        await updatePatientProfileAction({
          fullName,
          whatsapp,
          goal,
          currentWeight: currentWeight ? Number(currentWeight) : undefined,
          usualWeight: usualWeight ? Number(usualWeight) : undefined,
          height: height ? Number(height) : undefined,
          avatarDataUrl
        })
        setProfileMessage({ type: 'success', text: 'Perfil atualizado com sucesso!' })
      } catch (err: any) {
        setProfileMessage({ type: 'error', text: err.message || 'Erro ao salvar alterações.' })
      }
    })
  }

  // Handle password form submit
  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setPasswordMessage(null)

    if (newPassword.length < 6) {
      setPasswordMessage({ type: 'error', text: 'A senha deve ter pelo menos 6 caracteres.' })
      return
    }

    if (newPassword !== confirmPassword) {
      setPasswordMessage({ type: 'error', text: 'As senhas digitadas não coincidem.' })
      return
    }

    startPasswordTransition(async () => {
      try {
        await updatePatientPasswordAction(newPassword)
        setPasswordMessage({ type: 'success', text: 'Senha alterada com sucesso!' })
        setNewPassword('')
        setConfirmPassword('')
      } catch (err: any) {
        setPasswordMessage({ type: 'error', text: err.message || 'Erro ao alterar a senha.' })
      }
    })
  }

  return (
    <div className="bg-slate-50 min-h-screen py-8 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-3xl mx-auto space-y-8">
        
        {/* Top Header */}
        <div className="flex items-center justify-between">
          <Link 
            href="/paciente" 
            className="inline-flex items-center text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors bg-white px-3.5 py-2 rounded-xl border border-slate-200 shadow-2xs"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar à Área do Paciente
          </Link>
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            Invictus Saúde
          </span>
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Meu Perfil</h1>
          <p className="text-slate-500 text-sm mt-1">
            Gerencie seus dados pessoais, objetivo clínico, medidas e segurança de acesso.
          </p>
        </div>

        {initialData.anamneseCompleted ? (
          <section aria-label="Anamnese concluída" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 sm:p-6 flex items-start gap-4">
            <span className="shrink-0 rounded-xl bg-emerald-600 p-2.5 text-white">
              <CheckCircle2 className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-bold text-emerald-950">Anamnese concluída</h2>
              <p className="text-sm text-emerald-800 mt-1">Seu nutricionista já pode considerar essas informações no seu acompanhamento.</p>
            </div>
          </section>
        ) : (
          <section aria-label="Anamnese opcional" className="rounded-2xl bg-slate-950 p-5 sm:p-6 text-white shadow-lg shadow-slate-900/10 flex flex-col sm:flex-row sm:items-center gap-4 sm:justify-between">
            <div className="flex items-start gap-4">
              <span className="shrink-0 rounded-xl bg-blue-500/20 p-2.5 text-blue-200 ring-1 ring-blue-300/30">
                <ClipboardList className="w-5 h-5" />
              </span>
              <div>
                <h2 className="font-bold">Anamnese opcional</h2>
                <p className="text-sm text-slate-300 mt-1">Suas metas e feedbacks já estão liberados. Preencha quando quiser dar mais contexto ao seu acompanhamento.</p>
              </div>
            </div>
            <Link href="/anamnese" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-500 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-blue-400">
              Preencher agora <ArrowRight className="w-4 h-4" />
            </Link>
          </section>
        )}

        {/* 1. Formulário de Dados e Objetivo */}
        <form onSubmit={handleProfileSubmit} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="border-b border-slate-100 pb-5">
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <User className="w-5 h-5 text-blue-600" />
              Identidade e Foto
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Sua foto e identificação visíveis para você e seu nutricionista.
            </p>
          </div>

          {/* Seção Foto de Perfil */}
          <div className="flex flex-col sm:flex-row items-center gap-6 pb-2">
            <div className="relative group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
              <div className="w-24 h-24 rounded-full overflow-hidden bg-blue-100 border-2 border-blue-500 flex items-center justify-center text-blue-700 font-black text-2xl shadow-sm">
                {avatarPreview ? (
                  <img src={avatarPreview} alt="Foto de Perfil" className="w-full h-full object-cover" />
                ) : (
                  fullName.substring(0, 2).toUpperCase() || 'P'
                )}
              </div>
              <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Camera className="w-6 h-6 text-white" />
              </div>
            </div>

            <div className="space-y-1.5 text-center sm:text-left">
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handlePhotoChange} 
                accept="image/png,image/jpeg,image/webp" 
                className="hidden" 
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Alterar foto de perfil
              </button>
              <p className="text-xs text-slate-400">
                Formatos aceitos: JPG, PNG ou WebP até 5MB.
              </p>
            </div>
          </div>

          {/* Campos Pessoais */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <User size={13} className="text-blue-600" /> Nome Completo
              </label>
              <input 
                type="text" 
                required 
                value={fullName} 
                onChange={e => setFullName(e.target.value)} 
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <Phone size={13} className="text-blue-600" /> WhatsApp com DDD
              </label>
              <input 
                type="tel" 
                required 
                value={whatsapp} 
                onChange={e => setWhatsapp(e.target.value)} 
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <Mail size={13} className="text-slate-400" /> E-mail (Acesso à conta)
              </label>
              <input 
                type="email" 
                disabled 
                value={initialData.email} 
                className="w-full px-4 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-sm text-slate-500 cursor-not-allowed"
              />
              <span className="text-[11px] text-slate-400 mt-1 block">O e-mail é utilizado para login e não pode ser alterado diretamente.</span>
            </div>
          </div>

          {/* Objetivo Clínico */}
          <div className="pt-4 border-t border-slate-100 space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <Target size={14} className="text-rose-600" /> Seu Objetivo Atual
              </label>
              <textarea 
                rows={3} 
                value={goal} 
                onChange={e => setGoal(e.target.value)} 
                placeholder="Ex: Emagrecimento saudável, redução do percentual de gordura e mais energia para treinar..." 
                className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-sm font-medium text-slate-800 focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
              />
              <span className="text-xs text-slate-400 block mt-1">
                Seu nutricionista acompanha seu objetivo em todas as revisões semanais.
              </span>
            </div>

            {/* Medidas de Referência */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Scale size={13} className="text-emerald-600" /> Peso Atual (kg)
                </label>
                <input 
                  type="number" 
                  step="0.1" 
                  value={currentWeight} 
                  onChange={e => setCurrentWeight(e.target.value)} 
                  placeholder="Ex: 72.5"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Scale size={13} className="text-blue-600" /> Peso Habitual (kg)
                </label>
                <input 
                  type="number" 
                  step="0.1" 
                  value={usualWeight} 
                  onChange={e => setUsualWeight(e.target.value)} 
                  placeholder="Ex: 70.0"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Ruler size={13} className="text-purple-600" /> Altura (cm)
                </label>
                <input 
                  type="number" 
                  value={height} 
                  onChange={e => setHeight(e.target.value)} 
                  placeholder="Ex: 175"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
                />
              </div>
            </div>
          </div>

          {/* Feedback Profile Message */}
          {profileMessage && (
            <div className={`p-4 rounded-xl flex items-center gap-2 text-sm font-medium ${
              profileMessage.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
            }`}>
              {profileMessage.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
              {profileMessage.text}
            </div>
          )}

          <div className="pt-3">
            <button
              type="submit"
              disabled={profilePending}
              className="w-full sm:w-auto px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-xl transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
            >
              {profilePending ? 'Salvando alterações…' : 'Salvar Alterações do Perfil'}
            </button>
          </div>
        </form>

        {/* 2. Formulário de Alteração de Senha */}
        <form onSubmit={handlePasswordSubmit} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="border-b border-slate-100 pb-5">
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Lock className="w-5 h-5 text-indigo-600" />
              Segurança e Senha
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Altere sua senha de acesso ao aplicativo a qualquer momento.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="relative">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <KeyRound size={13} className="text-indigo-600" /> Nova Senha
              </label>
              <input 
                type={showPassword ? 'text' : 'password'} 
                required 
                minLength={6} 
                value={newPassword} 
                onChange={e => setNewPassword(e.target.value)} 
                placeholder="Mínimo 6 caracteres"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition-all pr-10"
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-8 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <KeyRound size={13} className="text-indigo-600" /> Confirmar Nova Senha
              </label>
              <input 
                type={showPassword ? 'text' : 'password'} 
                required 
                minLength={6} 
                value={confirmPassword} 
                onChange={e => setConfirmPassword(e.target.value)} 
                placeholder="Repita a nova senha"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition-all"
              />
            </div>
          </div>

          {/* Feedback Password Message */}
          {passwordMessage && (
            <div className={`p-4 rounded-xl flex items-center gap-2 text-sm font-medium ${
              passwordMessage.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
            }`}>
              {passwordMessage.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
              {passwordMessage.text}
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={passwordPending || !newPassword}
              className="w-full sm:w-auto px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm rounded-xl transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
            >
              {passwordPending ? 'Atualizando senha…' : 'Atualizar Senha'}
            </button>
          </div>
        </form>

      </div>
    </div>
  )
}
