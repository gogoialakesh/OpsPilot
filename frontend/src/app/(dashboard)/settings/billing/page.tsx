'use client'

import { useState } from 'react'
import Link from 'next/link'
import Script from 'next/script'
import { Check, Crown, Zap, Building2, Loader2, CreditCard } from 'lucide-react'
import { cn, formatCurrency } from '@/lib/utils'
import { BillingService } from '@/services/api-service'

const SETTINGS_NAV = [
  { href: '/settings/profile', label: 'Profile' },
  { href: '/settings/organization', label: 'Organization' },
  { href: '/settings/security', label: 'Security' },
  { href: '/settings/billing', label: 'Billing' },
  { href: '/settings/ai-settings', label: 'AI Settings' },
]

const PLANS = [
  { id: 'FREE', name: 'Free', price: 0, seats: 3, storage: '5GB', apiCalls: '10K/mo', icon: Zap, features: ['3 servers', '10 containers', 'Basic alerts', '7-day log retention', 'Community support'] },
  { id: 'PRO', name: 'Pro', price: 49, seats: 15, storage: '100GB', apiCalls: '500K/mo', icon: Crown, features: ['Unlimited servers', 'Unlimited containers', 'Advanced AI analysis', '30-day log retention', 'Slack/Discord alerts', 'Priority support', 'Custom dashboards'], popular: true },
  { id: 'ENTERPRISE', name: 'Enterprise', price: 199, seats: 999, storage: '1TB', apiCalls: 'Unlimited', icon: Building2, features: ['Everything in Pro', 'SSO / SAML', 'Custom AI models', '1-year log retention', 'SLA guarantee', 'Dedicated support', 'Custom integrations'] },
]

export default function BillingPage() {
  const [interval, setInterval] = useState<'MONTHLY' | 'YEARLY'>('MONTHLY')
  const [currentPlan, setCurrentPlan] = useState<'FREE' | 'PRO' | 'ENTERPRISE'>('FREE')
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null)
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  const handleUpgrade = async (planId: string, price: number) => {
    if (price === 0) {
      // Free plan downgrade/reset
      setLoadingPlan(planId)
      try {
        await BillingService.verifyPayment('', '', '', planId)
        setCurrentPlan('FREE')
        setNotification({ type: 'success', message: 'Switched to Free plan successfully' })
      } catch (err: any) {
        setNotification({ type: 'error', message: err.response?.data?.message || 'Failed to update plan' })
      } finally {
        setLoadingPlan(null)
      }
      return
    }

    setLoadingPlan(planId)
    setNotification(null)

    try {
      // Amount in paise: e.g., $49 is 4900 INR in standard test mapping
      const amountPaise = price * 100 * 80 // converting roughly to paise (approx 80 INR per USD)
      const orderData = await BillingService.createOrder(amountPaise, planId)

      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || 'rzp_test_TAeWH6x9ZFUskm',
        amount: orderData.amount,
        currency: orderData.currency,
        name: 'OpsPilot AI',
        description: `Upgrade to ${planId} Subscription`,
        order_id: orderData.order_id,
        handler: async function (response: any) {
          setLoadingPlan(planId)
          try {
            await BillingService.verifyPayment(
              response.razorpay_order_id,
              response.razorpay_payment_id,
              response.razorpay_signature,
              planId
            )
            setCurrentPlan(planId as any)
            setNotification({ type: 'success', message: `Subscription updated to ${planId}!` })
          } catch (err: any) {
            setNotification({ type: 'error', message: err.response?.data?.message || 'Payment signature verification failed' })
          } finally {
            setLoadingPlan(null)
          }
        },
        prefill: {
          name: 'John Doe',
          email: 'admin@acme.com',
          contact: '9999999999',
        },
        theme: {
          color: '#2563EB',
        },
        modal: {
          ondismiss: function () {
            setLoadingPlan(null)
            setNotification({ type: 'error', message: 'Payment window dismissed by user' })
          }
        }
      }

      const rzp = new (window as any).Razorpay(options)
      rzp.on('payment.failed', function (response: any) {
        setNotification({ type: 'error', message: response.error?.description || 'Payment transaction failed' })
        setLoadingPlan(null)
      })
      rzp.open()
    } catch (err: any) {
      setNotification({ type: 'error', message: err.response?.data?.message || 'Failed to initialize payment checkout' })
      setLoadingPlan(null)
    }
  }

  return (
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

      <div className="flex gap-6 max-w-[1200px]">
        <div className="w-52 shrink-0">
          <h2 className="text-xs font-semibold text-zinc-500 uppercase mb-3">Settings</h2>
          <nav className="space-y-0.5">
            {SETTINGS_NAV.map(item => (
              <Link key={item.href} href={item.href} className={cn('sidebar-item', item.href === '/settings/billing' && 'active')}>
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex-1 space-y-6">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-xl font-bold text-white">Billing & Plans</h2>
              <p className="text-sm text-zinc-500 mt-0.5">Manage your subscription and usage</p>
            </div>
          </div>

          {notification && (
            <div className={cn(
              'p-4 rounded-xl border text-sm flex gap-2 items-center animate-fade-in',
              notification.type === 'success' ? 'bg-green-500/10 border-green-500/20 text-green-400' : 'bg-red-500/10 border-red-500/20 text-red-400'
            )}>
              <CreditCard className="w-4 h-4 shrink-0" />
              <span>{notification.message}</span>
            </div>
          )}

          <div className="bg-card border border-border rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-sm font-medium text-zinc-400">Current Plan</p>
                <p className="text-xl font-bold text-white mt-0.5">
                  {currentPlan} · {currentPlan === 'FREE' ? 'Free' : currentPlan === 'PRO' ? '$49/month' : '$199/month'}
                </p>
              </div>
              {currentPlan !== 'FREE' && (
                <div className="text-right">
                  <p className="text-xs text-zinc-500">Next billing</p>
                  <p className="text-sm text-zinc-300">August 6, 2025</p>
                </div>
              )}
            </div>
            <div className="grid grid-cols-3 gap-3">
              {[{ label: 'Seats Used', v: '7 / 15' }, { label: 'Servers', v: '24 / ∞' }, { label: 'AI Calls (mo)', v: '12,450 / 500K' }].map(s => (
                <div key={s.label} className="bg-zinc-900/60 rounded-lg p-3 border border-zinc-800">
                  <p className="text-sm font-bold text-white">{s.v}</p>
                  <p className="text-xs text-zinc-500">{s.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-center gap-2 mb-4">
            {(['MONTHLY', 'YEARLY'] as const).map(i => (
              <button key={i} onClick={() => setInterval(i)} className={cn('px-4 py-1.5 rounded-lg text-sm font-medium transition-all', interval === i ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-zinc-200')}>
                {i === 'MONTHLY' ? 'Monthly' : 'Yearly (20% off)'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-4">
            {PLANS.map(plan => {
              const Icon = plan.icon
              const price = interval === 'YEARLY' ? Math.round(plan.price * 0.8) : plan.price
              const isCurrent = currentPlan === plan.id
              return (
                <div key={plan.id} className={cn('bg-card border rounded-xl p-5 flex flex-col relative', plan.popular ? 'border-primary/40 bg-primary/3' : 'border-border', isCurrent && 'ring-1 ring-primary/50')}>
                  {plan.popular && <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-primary text-white text-xs font-medium">Most Popular</div>}
                  <div className="flex items-center gap-2 mb-3">
                    <Icon className="w-5 h-5 text-primary" />
                    <p className="text-sm font-bold text-white">{plan.name}</p>
                  </div>
                  <div className="mb-4">
                    <p className="text-3xl font-bold text-white">{price === 0 ? 'Free' : `$${price}`}</p>
                    {price > 0 && <p className="text-xs text-zinc-500">/month{interval === 'YEARLY' ? ' billed yearly' : ''}</p>}
                  </div>
                  <ul className="space-y-2 flex-1 mb-4">
                    {plan.features.map(f => (
                      <li key={f} className="flex items-center gap-2 text-xs text-zinc-300">
                        <Check className="w-3 h-3 text-green-400 shrink-0" />{f}
                      </li>
                    ))}
                  </ul>
                  <button
                    onClick={() => !isCurrent && handleUpgrade(plan.id, price)}
                    disabled={isCurrent || loadingPlan !== null}
                    className={cn(
                      'w-full py-2 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-1.5',
                      isCurrent
                        ? 'bg-zinc-800 border border-zinc-700 text-zinc-400 cursor-default'
                        : 'bg-primary hover:bg-primary-hover text-white'
                    )}
                  >
                    {loadingPlan === plan.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {isCurrent ? 'Current Plan' : 'Upgrade'}
                  </button>
                </div>
              )
            })}
          </div>

          <div className="bg-card border border-border rounded-xl p-5">
            <h3 className="text-sm font-semibold text-white mb-3">Invoice History</h3>
            <table className="data-table">
              <thead><tr><th>Date</th><th>Amount</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {[{ d: 'Jul 6, 2025', a: '$49.00', s: 'PAID' }, { d: 'Jun 6, 2025', a: '$49.00', s: 'PAID' }, { d: 'May 6, 2025', a: '$49.00', s: 'PAID' }].map(inv => (
                  <tr key={inv.d}>
                    <td className="text-zinc-300">{inv.d}</td>
                    <td className="text-zinc-300">{inv.a}</td>
                    <td><span className="badge badge-success">{inv.s}</span></td>
                    <td><button className="text-xs text-primary hover:text-blue-400 transition-colors">Download</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  )
}
