import { createContext, useContext, useState } from 'react'
import { CASES } from '../mocks/cases'
import { STATIC_BATCHES } from '../mocks/paymentBatches'

// Session-scoped state overlay on top of the static cases.js fixture.
// Simulates atomic batch payment for Phase 1 demo purposes. The
// runtime paidKeys set merges with cases.js's is_paid field so that
// the "is this case paid?" question has a single source of truth.
//
// Phase 2 will replace this provider's internals with API calls to:
//   GET  /api/payment/preview
//   GET  /api/payment/history
//   POST /api/payment/execute
// and the consumer components will not need to change their hook
// usage — only the PaymentProvider implementation swaps.

const PaymentContext = createContext(null)

export function PaymentProvider({ children }) {
  const [runtimePaidKeys, setRuntimePaidKeys] = useState(() => new Set())
  const [runtimeBatches, setRuntimeBatches] = useState([])

  const isCasePaid = (caseRecord) => {
    return caseRecord.is_paid || runtimePaidKeys.has(caseRecord.match_key)
  }

  // Payroll preview data: verified, non-unmatched, not-yet-paid.
  // Includes carry-forward (old unpaid verified) per the spec's
  // billing rule: "old unpaid verified records auto-included if not
  // in Payment_History".
  const getUnpaidVerifiedCases = () => {
    return CASES.filter(
      (c) => c.verify_date && !c.unmatched_source && !isCasePaid(c)
    )
  }

  // Payment history: newest first. Runtime-executed batches appear
  // above the static historical batch.
  const getAllBatches = () => {
    return [...runtimeBatches, ...STATIC_BATCHES]
  }

  // Atomic execute: mark all records paid AND create a new batch in
  // a single React state transition. React's batched updates make
  // both state changes appear atomically from the consumer's
  // perspective — neither the payroll preview nor the payment history
  // can observe an intermediate state where one updated and the other
  // didn't. Phase 2 will run inside a real DB transaction with
  // rollback semantics per the spec's services/payment_service.py.
  const executePayment = ({ records, billingMonth, executedBy }) => {
    if (!records.length) {
      throw new Error('No records to process')
    }
    const matchKeys = records.map((r) => r.match_key)

    // Duplicate check — matches spec's pre-flight validation in
    // execute_batch_payment before the DB transaction begins.
    if (new Set(matchKeys).size !== matchKeys.length) {
      throw new Error('Duplicate match_keys detected within batch')
    }

    // Already-paid check against runtime set. Static paid cases are
    // already excluded by getUnpaidVerifiedCases so they cannot appear
    // in the records argument.
    const alreadyPaid = matchKeys.filter((k) => runtimePaidKeys.has(k))
    if (alreadyPaid.length > 0) {
      throw new Error(
        `${alreadyPaid.length} records already paid: ${alreadyPaid.join(', ')}`
      )
    }

    const batchIdSuffix = Date.now()
      .toString(36)
      .toUpperCase()
      .slice(-8)
      .padStart(8, '0')
    const batch = {
      batch_id: `PAY-${billingMonth}-${batchIdSuffix}`,
      billing_month: billingMonth,
      executed_by: executedBy,
      executed_at: new Date().toISOString(),
      total_records: records.length,
      total_amount: records.reduce((sum, r) => sum + r.price, 0),
      total_fee: records.reduce((sum, r) => sum + r.doctor_fee_20, 0),
      status: 'SUCCESS',
      match_keys_snapshot: matchKeys,
    }

    // Atomic update: both state pieces update in the same React batch
    setRuntimePaidKeys((prev) => {
      const next = new Set(prev)
      matchKeys.forEach((k) => next.add(k))
      return next
    })
    setRuntimeBatches((prev) => [batch, ...prev])

    return batch
  }

  return (
    <PaymentContext.Provider
      value={{ isCasePaid, getUnpaidVerifiedCases, getAllBatches, executePayment }}
    >
      {children}
    </PaymentContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePayment() {
  const ctx = useContext(PaymentContext)
  if (ctx === null) {
    throw new Error('usePayment must be used within a PaymentProvider')
  }
  return ctx
}
