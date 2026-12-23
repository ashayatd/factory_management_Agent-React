import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import TenantLogin from './pages/tenant/TenantLogin'
import TenantRegister from './pages/tenant/TenantRegister'
import Orders from './pages/tenant/Orders'
import TenantLayout from './pages/tenant/TenantLayout'
import Employees from './pages/tenant/Employees'
import Machines from './pages/tenant/Machines'
import Purchases from './pages/tenant/Purchases'
import PurchaseDetail from './pages/tenant/PurchaseDetail'
import RawMaterials from './pages/tenant/RawMaterials'
import Products from './pages/tenant/Products'
import ProductDetail from './pages/tenant/ProductDetail'
import ProductStock from './pages/tenant/ProductStock'
import OrderDetail from './pages/tenant/OrderDetail'
import AssemblyLine from './pages/tenant/AssemblyLine'
import BatchDetail from './pages/tenant/BatchDetail'
import CustomerLogin from './pages/customer/CustomerLogin'
import CustomerRegister from './pages/customer/CustomerRegister'
import CustomerProducts from './pages/customer/CustomerProducts'
import CustomerLayout from './pages/customer/CustomerLayout'
import Cart from './pages/customer/Cart'
import CustomerOrders from './pages/customer/CustomerOrders'
import Profile from './pages/customer/Profile'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/tenant/login" replace />} />
        <Route path="/tenant/login" element={<TenantLogin />} />
        <Route path="/tenant/register" element={<TenantRegister />} />
        <Route path="/tenant" element={<TenantLayout />}>
          <Route index element={<Navigate to="orders" replace />} />
          <Route path="orders" element={<Orders />} />
          <Route path="orders/:orderId" element={<OrderDetail />} />
          <Route path="batches" element={<AssemblyLine />} />
          <Route path="batches/:batchId" element={<BatchDetail />} />
          <Route path="purchases" element={<Purchases />} />
          <Route path="purchases/:purchaseId" element={<PurchaseDetail />} />
          <Route path="raw-materials" element={<RawMaterials />} />
          <Route path="products" element={<Products />} />
          <Route path="products/:productId" element={<ProductDetail />} />
          <Route path="product-stock" element={<ProductStock />} />
          <Route path="employees" element={<Employees />} />
          <Route path="machines" element={<Machines />} />
        </Route>
        <Route path="/customer/login" element={<CustomerLogin />} />
        <Route path="/customer/register" element={<CustomerRegister />} />
        <Route path="/customer" element={<CustomerLayout />}>
          <Route index element={<Navigate to="products" replace />} />
          <Route path="products" element={<CustomerProducts />} />
          <Route path="cart" element={<Cart />} />
          <Route path="orders" element={<CustomerOrders />} />
          <Route path="profile" element={<Profile />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
