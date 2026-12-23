import PortalLayout from '../PortalLayout'

const groups = [
  ['Operations', [
    ['orders', 'Orders', 'M9 5H5v16h14V5h-4M9 3h6v4H9zM9 12h6m-6 4h4'],
    ['batches', 'Assembly line', 'M3 14h18v6H3zM5 11V5h6v6zm9 0V5h5v6zM7 17h.1M12 17h.1M17 17h.1'],
  ]],
  ['Inventory', [
    ['purchases', 'Purchases', 'M2 4h3l3 12h11l3-9H6m3 13h1m7 0h1'],
    ['raw-materials', 'Raw materials', 'M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5'],
    ['products', 'Products', 'M3 7l9-5 9 5v10l-9 5-9-5zm0 0 9 5 9-5m-9 5v10M8 5l9 5'],
    ['product-stock', 'Finished stock', 'M3 21V8l9-5 9 5v13zM7 21V11h10v10m-10-7h10M7 17h10'],
  ]],
  ['Resources', [
    ['employees', 'Employees', 'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21v-2q0-4 7-4t7 4v2M16 4q6 4 0 8m2 3q4 1 4 6'],
    ['machines', 'Machines', 'M4 21h16M6 21v-5h12v5M8 16V5H5V3h14v7h-7V7H8m7 3v3m-2 0h4'],
  ]],
]

export default function TenantLayout() {
  return <PortalLayout portal="tenant" groups={groups} />
}
