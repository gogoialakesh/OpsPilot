'use client'

import { useState, useEffect } from 'react'
import {
  GraduationCap, Search, Plus, BookOpen, Clock, Sparkles, CheckCircle2,
  Loader2, X, AlertCircle, FileText, ChevronRight
} from 'lucide-react'
import { SreService } from '@/services/api-service'

export default function SreLibraryPage() {
  const [activeTab, setActiveTab] = useState<'knowledge' | 'runbooks'>('knowledge')
  const [searchQuery, setSearchQuery] = useState('')
  const [knowledgeEntries, setKnowledgeEntries] = useState<any[]>([])
  const [loadingKnowledge, setLoadingKnowledge] = useState(true)

  // Runbook selection & state
  const [selectedService, setSelectedService] = useState('opspilot-api')
  const [runbookSteps, setRunbookSteps] = useState<string[]>([])
  const [loadingRunbook, setLoadingRunbook] = useState(false)
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({})

  // Modal state
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [formData, setFormData] = useState({
    incidentTitle: '',
    rootCause: '',
    resolution: '',
    timeToRecover: '',
    lessonsLearned: '',
  })

  // Load knowledge base list
  useEffect(() => {
    if (activeTab === 'knowledge') {
      setLoadingKnowledge(true)
      SreService.getKnowledgeEntries()
        .then(setKnowledgeEntries)
        .catch(() => {})
        .finally(() => setLoadingKnowledge(false))
    }
  }, [activeTab])

  // Load selected runbook
  useEffect(() => {
    if (activeTab === 'runbooks') {
      setLoadingRunbook(true)
      setCheckedSteps({})
      SreService.getRunbook(selectedService)
        .then(setRunbookSteps)
        .catch(() => {})
        .finally(() => setLoadingRunbook(false))
    }
  }, [activeTab, selectedService])

  const filteredKnowledge = knowledgeEntries.filter(
    (entry) =>
      entry.incidentTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      entry.rootCause.toLowerCase().includes(searchQuery.toLowerCase()) ||
      entry.lessonsLearned.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const handleCreateEntry = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.incidentTitle || !formData.rootCause || !formData.resolution) {
      setErrorMsg('Incident Title, Root Cause, and Resolution are required.')
      return
    }

    setSaving(true)
    setErrorMsg('')
    try {
      await SreService.createKnowledgeEntry({
        incidentTitle: formData.incidentTitle,
        rootCause: formData.rootCause,
        resolution: formData.resolution,
        timeToRecover: formData.timeToRecover || 'N/A',
        lessonsLearned: formData.lessonsLearned || 'None',
      })
      // Reset & Reload
      setFormData({
        incidentTitle: '',
        rootCause: '',
        resolution: '',
        timeToRecover: '',
        lessonsLearned: '',
      })
      setShowCreateModal(false)
      const updated = await SreService.getKnowledgeEntries()
      setKnowledgeEntries(updated)
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Failed to save SRE knowledge base entry.')
    } finally {
      setSaving(false)
    }
  }

  const toggleStep = (idx: number) => {
    setCheckedSteps((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }))
  }

  return (
    <div className="space-y-6 max-w-[1600px] pb-12">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <GraduationCap className="w-6 h-6 text-primary" />
            SRE Operations Library
          </h2>
          <p className="text-sm text-zinc-500 mt-0.5">
            Operational runbooks, automated checklists, and post-mortem knowledge bases.
          </p>
        </div>
        {activeTab === 'knowledge' && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="btn-primary text-xs flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> New Knowledge Entry
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border">
        <button
          onClick={() => setActiveTab('knowledge')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'knowledge'
              ? 'border-primary text-white'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Knowledge Base (Post-Mortems)
        </button>
        <button
          onClick={() => setActiveTab('runbooks')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'runbooks'
              ? 'border-primary text-white'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          SOP Runbooks
        </button>
      </div>

      {/* Tab Content: Knowledge Base */}
      {activeTab === 'knowledge' && (
        <div className="space-y-4">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search post-mortems by title, root cause..."
              className="input-base pl-9"
            />
          </div>

          {loadingKnowledge ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : filteredKnowledge.length === 0 ? (
            <div className="bg-zinc-900/40 border border-border rounded-xl p-12 text-center">
              <BookOpen className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
              <p className="text-zinc-400 font-medium">No SRE Knowledge Base entries found</p>
              <p className="text-xs text-zinc-500 mt-1">
                Create a new knowledge entry or save SRE incident diagnostics from the AI Chat Console.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredKnowledge.map((entry) => (
                <div
                  key={entry.id}
                  className="bg-zinc-900/60 border border-border hover:border-zinc-700 rounded-xl p-5 transition-all duration-200 space-y-3"
                >
                  <div className="flex justify-between items-start gap-4">
                    <h3 className="font-bold text-white text-base leading-snug">{entry.incidentTitle}</h3>
                    <div className="flex items-center gap-1.5 shrink-0 bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-full text-[10px] font-semibold text-primary">
                      <Clock className="w-3 h-3" />
                      MTTR: {entry.timeToRecover}
                    </div>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="text-zinc-500 font-medium uppercase tracking-wider text-[10px]">Root Cause</span>
                      <p className="text-zinc-300 mt-0.5 font-sans leading-relaxed">{entry.rootCause}</p>
                    </div>

                    <div>
                      <span className="text-zinc-500 font-medium uppercase tracking-wider text-[10px]">Resolution Action</span>
                      <p className="text-zinc-300 mt-0.5 font-sans leading-relaxed">{entry.resolution}</p>
                    </div>

                    {entry.lessonsLearned && (
                      <div>
                        <span className="text-zinc-500 font-medium uppercase tracking-wider text-[10px]">Lessons Learned</span>
                        <p className="text-zinc-400 mt-0.5 font-sans leading-relaxed italic">{entry.lessonsLearned}</p>
                      </div>
                    )}
                  </div>
                  <div className="pt-2 border-t border-zinc-800/40 text-[10px] text-zinc-600">
                    Logged {new Date(entry.createdAt).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab Content: SOP Runbooks */}
      {activeTab === 'runbooks' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Services Selector Sidebar */}
          <div className="lg:col-span-4 bg-zinc-900/40 border border-border rounded-xl p-4 space-y-2">
            <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider px-2 mb-3">Target Services</h3>
            {['opspilot-api', 'postgres-main', 'redis-cache'].map((service) => (
              <button
                key={service}
                onClick={() => setSelectedService(service)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-left text-sm transition-all duration-150 ${
                  selectedService === service
                    ? 'bg-primary/10 border border-primary/30 text-white font-medium'
                    : 'border border-transparent hover:bg-zinc-800/40 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <span className="font-mono">{service}</span>
                <ChevronRight className="w-4 h-4 opacity-60" />
              </button>
            ))}
          </div>

          {/* SOP Checklists Display */}
          <div className="lg:col-span-8 bg-zinc-900/60 border border-border rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <span className="bg-zinc-800 text-zinc-300 font-mono text-[10px] px-2 py-0.5 rounded border border-border">
                  Active SOP
                </span>
                <h3 className="text-lg font-bold text-white mt-1.5 font-mono">{selectedService}</h3>
              </div>
              <div className="text-xs text-zinc-500">
                {Object.keys(checkedSteps).filter(k => checkedSteps[parseInt(k)]).length} / {runbookSteps.length} Completed
              </div>
            </div>

            {loadingRunbook ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : (
              <div className="space-y-3">
                {runbookSteps.map((step, idx) => {
                  const isChecked = checkedSteps[idx] || false
                  return (
                    <div
                      key={idx}
                      onClick={() => toggleStep(idx)}
                      className={`flex items-start gap-3 p-3.5 rounded-lg border transition-all duration-150 cursor-pointer ${
                        isChecked
                          ? 'bg-zinc-900/30 border-green-500/20 opacity-60'
                          : 'bg-zinc-900/80 border-border hover:border-zinc-700'
                      }`}
                    >
                      <button className={`w-5 h-5 rounded flex items-center justify-center border shrink-0 mt-0.5 transition-colors ${
                        isChecked
                          ? 'bg-green-500 border-green-500 text-white'
                          : 'border-zinc-700 bg-transparent hover:border-zinc-500'
                      }`}>
                        {isChecked && <CheckCircle2 className="w-3.5 h-3.5" />}
                      </button>
                      <div className="flex-1">
                        <span className={`text-xs font-mono text-zinc-500 mr-1.5`}>Step 0{idx + 1}.</span>
                        <span className={`text-sm text-zinc-200 ${isChecked ? 'line-through text-zinc-500' : ''}`}>
                          {step}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal: New Knowledge Entry */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowCreateModal(false)} />
          <div className="relative bg-zinc-950 border border-border rounded-xl max-w-lg w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-primary" /> Add Post-Mortem Log
              </h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-zinc-500 hover:text-zinc-300 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {errorMsg && (
              <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-lg text-xs">
                <AlertCircle className="w-4 h-4" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleCreateEntry} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Incident Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Memory Leak in API Gateway"
                  value={formData.incidentTitle}
                  onChange={(e) => setFormData({ ...formData, incidentTitle: e.target.value })}
                  className="input-base"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Time to Recover</label>
                  <input
                    type="text"
                    placeholder="e.g. 15m or 2h"
                    value={formData.timeToRecover}
                    onChange={(e) => setFormData({ ...formData, timeToRecover: e.target.value })}
                    className="input-base"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Affected Services</label>
                  <input
                    type="text"
                    placeholder="e.g. API, Database"
                    className="input-base"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Root Cause *</label>
                <textarea
                  required
                  rows={2}
                  placeholder="Detailed root cause of the failure..."
                  value={formData.rootCause}
                  onChange={(e) => setFormData({ ...formData, rootCause: e.target.value })}
                  className="input-base resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Resolution Action *</label>
                <textarea
                  required
                  rows={2}
                  placeholder="Steps taken to recover the service..."
                  value={formData.resolution}
                  onChange={(e) => setFormData({ ...formData, resolution: e.target.value })}
                  className="input-base resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Lessons Learned</label>
                <textarea
                  rows={2}
                  placeholder="What can be improved to prevent recurrence..."
                  value={formData.lessonsLearned}
                  onChange={(e) => setFormData({ ...formData, lessonsLearned: e.target.value })}
                  className="input-base resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn-secondary text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-primary text-xs flex items-center gap-1.5"
                >
                  {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
