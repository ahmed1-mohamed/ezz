import {
  TrendingUp,
  DollarSign,
  Receipt,
  Percent,
  CreditCard,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

function formatVal(val, curr = '$') {
  const num = Number(val || 0)
  return `${num.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} ${curr}`
}

export default function PaymentsStats({ stats = {}, currency = '$' }) {
  const { i18n } = useTranslation()
  const isRtl = i18n.language.startsWith('ar')
  const paid = stats.paid || {}
  const items = [
    {
      title: isRtl ? 'إجمالي المحصل' : 'Total Collected',
      value: formatVal(paid.totalCollectedAmount, currency),
      subValue: isRtl ? `${paid.count ?? 0} عملية مدفوعة` : `${paid.count ?? 0} paid subscriptions`,
      icon: DollarSign,
      textColor: 'text-emerald-600 dark:text-emerald-400',
      iconBg: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400',
      borderColor: 'border-emerald-100 dark:border-emerald-900/30',
    },
    {
      title: isRtl ? 'صافي الإيرادات' : 'Net Revenue',
      value: formatVal(paid.netRevenueAfterFeesAndTax, currency),
      icon: TrendingUp,
      textColor: 'text-[#005953] dark:text-emerald-400',
      iconBg: 'bg-[#005953]/10 dark:bg-emerald-950/40 text-[#005953] dark:text-emerald-400',
      borderColor: 'border-[#005953]/20 dark:border-emerald-900/30',
    },
    {
      title: isRtl ? 'إجمالي الضريبة' : 'Total Tax',
      value: formatVal(paid.totalTaxAmount ?? stats.totalTaxAmount, currency),
      subValue: isRtl ? 'إجمالي الضرائب المحصلة' : 'Total collected taxes',
      icon: Receipt,
      textColor: 'text-blue-600 dark:text-blue-400',
      iconBg: 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400',
      borderColor: 'border-blue-100 dark:border-blue-900/30',
    },
    {
      title: isRtl ? 'رسوم بوابة الدفع' : 'Payment Gateway Fees',
      value: formatVal(paid.totalStripeFees ?? stats.totalStripeFees, currency),
      subValue: isRtl ? 'رسوم Stripe على المدفوعات' : 'Stripe processing fees',
      icon: CreditCard,
      textColor: 'text-orange-600 dark:text-orange-400',
      iconBg: 'bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400',
      borderColor: 'border-orange-100 dark:border-orange-900/30',
    },
    {
      title: isRtl ? 'الخصومات الممنوحة' : 'Discounts Given',
      value: formatVal(paid.totalDiscountGiven, currency),
      subValue: isRtl ? 'عبر الكوبونات الترويجية' : 'Via promo coupons',
      icon: Percent,
      textColor: 'text-purple-600 dark:text-purple-400',
      iconBg: 'bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400',
      borderColor: 'border-purple-100 dark:border-purple-900/30',
    },
  ]
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
      {items.map((item, idx) => {
        const Icon = item.icon
        return (
          <div
            key={idx}
            className={`bg-white dark:bg-slate-900 rounded-3xl p-5 border ${item.borderColor} shadow-sm flex flex-col justify-between transition-all hover:shadow-md text-start`}
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400 text-xs font-bold leading-snug">
                {item.title}
              </span>
              <div className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${item.iconBg}`}>
                <Icon size={18} />
              </div>
            </div>
            <div className="mt-3">
              <span className={`text-2xl font-extrabold tracking-tight ${item.textColor} block`}>
                {item.value}
              </span>
              {item.subValue && (
                <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 mt-1 block">
                  {item.subValue}
                </span>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
