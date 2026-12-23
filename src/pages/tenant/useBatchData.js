import { useEffect, useState } from 'react'
import api from '../../api/api'
import { batchProduct, costEstimate, roundPlan } from './batch'

// A failed secondary lookup must not prevent a manager from running the batch.
export function useBatchData(batch, orderId) {
  const [result, setResult] = useState(null)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const get = path => api.get('/tenant/' + path, { signal }).then(r => r.data).catch(() => null)
    async function load() {
      const [orders, products, employees, machines] = await Promise.all([
        orderId ? get('order') : [], get('product'), get('employee'), get('machine'),
      ])
      if (signal.aborted) return
      const order = orders?.find(o => o.id === Number(orderId))
      const product = batchProduct(batch, products, order)
      const steps = product ? await get('product/' + product.id + '/steps') : null
      if (signal.aborted) return
      const plan = roundPlan(batch, product, steps)
      const costs = costEstimate(batch, plan, employees, machines)
      setResult({ batch, order, product, plan, costs })
    }
    load()
    return () => controller.abort()
  }, [batch, orderId])
  return result?.batch === batch ? result : {}
}

// Refresh after a stock mutation and when opening the confirmation form.
export function useInventory(batch, editing) {
  const [result, setResult] = useState(null)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    async function load() {
      try {
        const { data } = await api.get('/tenant/inventory', { signal })
        const stock = new Map(data.map(m => [m.id, m.total_stock]))
        if (!signal.aborted) setResult({ batch, editing, stock })
      } catch {
        if (!signal.aborted) setResult({ batch, editing, stock: null })
      }
    }
    load()
    return () => controller.abort()
  }, [batch, editing])
  return result?.batch === batch && result.editing === editing ? result.stock : undefined
}
