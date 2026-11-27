'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import {
  Plus, Search, Eye, Download, X, Upload, CheckCircle2,
  FileText, Cpu, ShieldCheck, Calendar, ArrowRight, RefreshCw,
  Sparkles, Check, AlertTriangle, Layers, Tag, Send, Clock,
  Building2, MapPin, Phone, User, CheckCircle, Info, Zap
} from 'lucide-react'

interface AdminDevicePlan {
  id: string
  name: string
  duration_type: string
  duration: number
  amount: string | number
  tax_percent: string | number
  total_amount: string | number
  status: string
  device_type: string
  device_name: string
  device_model?: string
  imei_no?: string
  description?: string
  plan_description?: string
  image_url?: string
  created_at?: string
  brand?: string
}

interface AdminDeviceSetup {
  id: string
  name: string
  model: string
  device_type: string
}

interface DeviceRecord {
  id: string | number
  deviceName: string
  deviceType: string
  deviceModel: string
  brand: string
  simNo: string
  simImei: string
  deviceSrNo: string
  planName: string
  durationDays: number
  amount: number
  taxPercent: number
  totalAmount: number
  paymentMode: string
  transactionId: string
  paymentStatus: string
  status: string
  rechargeStatus?: string
  pendingPlanName?: string
  imageUrl?: string
  validFrom: string
  validTo: string
  expiryDays: number
  createdAt?: string
  contactPerson?: string
  contactMobile?: string
  deliveryAddress?: string
  remarks?: string
}

interface RechargeRequestItem {
  id: string
  school_name: string
  device_name: string
  imei_no: string
  device_type: string
  plan_duration: string
  amount: number
  total_amount: number
  payment_reference: string
  description: string
  verified: boolean
  created_at_formatted?: string
  created_at?: string
  start_date_formatted?: string
  end_date_formatted?: string
}

export default function DeviceModulePage() {
  // Two distinct tabs: Device Request vs Device Recharge
  const [activeTab, setActiveTab] = useState<'device-request' | 'device-recharge'>('device-request')
  const [view, setView] = useState<'list' | 'details'>('list')
  const [selectedDevice, setSelectedDevice] = useState<DeviceRecord | null>(null)

  // API Data
  const [plans, setPlans] = useState<AdminDevicePlan[]>([])
  const [devicesList, setDevicesList] = useState<DeviceRecord[]>([])
  const [deviceSetups, setDeviceSetups] = useState<AdminDeviceSetup[]>([])
  const [deviceTypes, setDeviceTypes] = useState<string[]>([])
  const [rechargeRequests, setRechargeRequests] = useState<RechargeRequestItem[]>([])
  const [loading, setLoading] = useState(true)

  // Filters
  const [deviceTypeFilter, setDeviceTypeFilter] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [catalogDisplayMode, setCatalogDisplayMode] = useState<'cards' | 'table'>('cards')

  // ── MODAL 1: DEVICE REQUEST MODAL STATE (Only select device & plan added by admin, no purchase) ──
  const [requestModalOpen, setRequestModalOpen] = useState(false)
  const [selectedPlanForRequest, setSelectedPlanForRequest] = useState<AdminDevicePlan | null>(null)
  const [selectedDeviceSetupId, setSelectedDeviceSetupId] = useState('')
  const [formPlanId, setFormPlanId] = useState('')
  const [formDeviceType, setFormDeviceType] = useState('GPS')
  const [formDeviceName, setFormDeviceName] = useState('')
  const [formDeviceModel, setFormDeviceModel] = useState('')
  const [formBrand, setFormBrand] = useState('Academy Setu Tech')
  const [formQuantity, setFormQuantity] = useState(1)
  const [formContactPerson, setFormContactPerson] = useState('Cosmopolitan Admin')
  const [formContactMobile, setFormContactMobile] = useState('9876543210')
  const [formDeliveryAddress, setFormDeliveryAddress] = useState('Main Campus, Block A')
  const [formRemarks, setFormRemarks] = useState('')
  const [submittingRequest, setSubmittingRequest] = useState(false)

  // ── MODAL 2: SEND RECHARGE REQUEST MODAL STATE (Only select device & plan added by admin, no purchase) ──
  const [rechargeModalOpen, setRechargeModalOpen] = useState(false)
  const [rechargeDeviceId, setRechargeDeviceId] = useState('')
  const [rechargePlanId, setRechargePlanId] = useState('')
  const [rechargeDescription, setRechargeDescription] = useState('')
  const [customDeviceName, setCustomDeviceName] = useState('')
  const [customDeviceType, setCustomDeviceType] = useState('GPS')
  const [customDeviceSrNo, setCustomDeviceSrNo] = useState('')
  const [customSimNo, setCustomSimNo] = useState('')
  const [submittingRecharge, setSubmittingRecharge] = useState(false)

  // Toast State
  const [toastOpen, setToastOpen] = useState(false)
  const [toastMsg, setToastMsg] = useState('')

  const triggerToast = (msg: string) => {
    setToastMsg(msg)
    setToastOpen(true)
    setTimeout(() => setToastOpen(false), 3500)
  }

  // Fetch all devices & plans from backend API
  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (deviceTypeFilter) params.append('deviceType', deviceTypeFilter)
      if (searchQuery) params.append('search', searchQuery)

      const [resDevices, resRecharges] = await Promise.all([
        fetch(`/api/institute/device?${params.toString()}`),
        fetch('/api/institute/device/recharge')
      ])

      const jsonDevices = await resDevices.json()
      if (jsonDevices.success && jsonDevices.data) {
        setPlans(jsonDevices.data.plans || [])
        setDevicesList(jsonDevices.data.devices || [])
        if (jsonDevices.data.deviceSetups?.length) {
          setDeviceSetups(jsonDevices.data.deviceSetups)
        }
        if (jsonDevices.data.deviceTypes?.length) {
          setDeviceTypes(jsonDevices.data.deviceTypes)
        }
      }

      const jsonRecharges = await resRecharges.json()
      if (jsonRecharges.success && Array.isArray(jsonRecharges.data)) {
        setRechargeRequests(jsonRecharges.data)
      }
    } catch (err) {
      console.error('Error fetching institute devices:', err)
      triggerToast('Error loading device records')
    } finally {
      setLoading(false)
    }
  }, [deviceTypeFilter, searchQuery])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // Derived unique admin hardware setups
  const availableAdminDevices = useMemo(() => {
    const list: { id: string; name: string; model: string; device_type: string }[] = []
    const seen = new Set<string>()

    deviceSetups.forEach(s => {
      const key = `${s.name}:::${s.model}`.toLowerCase()
      if (!seen.has(key)) {
        seen.add(key)
        list.push({ id: s.id, name: s.name, model: s.model, device_type: s.device_type })
      }
    })

    // Include any devices from active plans if not in deviceSetups
    plans.forEach(p => {
      const devName = p.device_name || p.name
      const devModel = p.device_model || 'Standard'
      const key = `${devName}:::${devModel}`.toLowerCase()
      if (!seen.has(key)) {
        seen.add(key)
        list.push({ id: p.id, name: devName, model: devModel, device_type: p.device_type })
      }
    })

    return list
  }, [deviceSetups, plans])

  // Plans available for selected admin device in Device Request Modal
  const plansForSelectedDevice = useMemo(() => {
    if (!selectedDeviceSetupId) return plans
    const chosenSetup = availableAdminDevices.find(d => d.id === selectedDeviceSetupId)
    if (!chosenSetup) return plans

    const matched = plans.filter(p => 
      (p.device_name && p.device_name.toLowerCase() === chosenSetup.name.toLowerCase()) ||
      (p.device_type && p.device_type.toLowerCase() === chosenSetup.device_type.toLowerCase())
    )
    return matched.length > 0 ? matched : plans
  }, [selectedDeviceSetupId, availableAdminDevices, plans])

  // Active registered devices (for recharge tab)
  const activeRegisteredDevices = useMemo(() => {
    return devicesList.filter(d => d.status === 'Active')
  }, [devicesList])

  // Pending device requisition requests
  const pendingDeviceRequests = useMemo(() => {
    return devicesList.filter(d => d.status === 'Pending Approval' || d.status === 'Requested')
  }, [devicesList])

  // Filtered devices list for recharge
  const filteredActiveDevices = useMemo(() => {
    return activeRegisteredDevices.filter(d => {
      if (deviceTypeFilter && d.deviceType !== deviceTypeFilter) return false
      if (searchQuery) {
        const q = searchQuery.toLowerCase()
        return (
          d.deviceName.toLowerCase().includes(q) ||
          d.deviceSrNo.toLowerCase().includes(q) ||
          d.simNo.toLowerCase().includes(q) ||
          d.planName.toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [activeRegisteredDevices, deviceTypeFilter, searchQuery])

  // Plans available for the device selected in the Recharge Modal
  const plansForRechargeModal = useMemo(() => {
    if (!rechargeDeviceId || rechargeDeviceId === 'custom') return plans
    const dev = devicesList.find(d => String(d.id) === String(rechargeDeviceId))
    if (!dev) return plans
    const matched = plans.filter(p => 
      (p.device_name && p.device_name.toLowerCase() === dev.deviceName.toLowerCase()) ||
      (p.device_type && p.device_type.toLowerCase() === dev.deviceType.toLowerCase())
    )
    return matched.length > 0 ? matched : plans
  }, [rechargeDeviceId, devicesList, plans])

  // Selected plan calculation for recharge modal
  const currentSelectedRechargePlan = useMemo(() => {
    return plans.find(p => p.id === rechargePlanId) || plansForRechargeModal[0] || plans[0]
  }, [plans, plansForRechargeModal, rechargePlanId])

  // ── OPEN DEVICE REQUEST MODAL ──
  const handleInitiateRequest = (plan: AdminDevicePlan) => {
    setSelectedPlanForRequest(plan)
    setFormPlanId(plan.id)
    setFormDeviceType(plan.device_type)
    setFormDeviceModel(plan.device_model || 'Standard')
    setFormBrand(plan.brand || 'Academy Setu Tech')
    setFormDeviceName(`${plan.device_name || plan.name} - Unit 01`)
    setFormQuantity(1)
    setFormContactPerson('Cosmopolitan Admin')
    setFormContactMobile('9876543210')
    setFormDeliveryAddress('Main Campus, Block A')
    setFormRemarks('')

    const matchedSetup = availableAdminDevices.find(d => 
      d.name.toLowerCase() === (plan.device_name || '').toLowerCase() ||
      d.device_type.toLowerCase() === plan.device_type.toLowerCase()
    )
    setSelectedDeviceSetupId(matchedSetup?.id || availableAdminDevices[0]?.id || '')
    setRequestModalOpen(true)
  }

  // Handle hardware device dropdown change in Device Request modal
  const handleDeviceSetupChange = (setupId: string) => {
    setSelectedDeviceSetupId(setupId)
    const foundSetup = availableAdminDevices.find(d => d.id === setupId)
    if (foundSetup) {
      setFormDeviceType(foundSetup.device_type)
      setFormDeviceModel(foundSetup.model)
      setFormDeviceName(`${foundSetup.name} - Unit 01`)

      const matchingPlans = plans.filter(p => 
        (p.device_name && p.device_name.toLowerCase() === foundSetup.name.toLowerCase()) ||
        (p.device_type && p.device_type.toLowerCase() === foundSetup.device_type.toLowerCase())
      )
      if (matchingPlans.length > 0) {
        setFormPlanId(matchingPlans[0].id)
        setSelectedPlanForRequest(matchingPlans[0])
      }
    }
  }

  // Handle plan dropdown change in Device Request modal
  const handlePlanSelectionChange = (planId: string) => {
    setFormPlanId(planId)
    const found = plans.find(p => p.id === planId)
    if (found) {
      setSelectedPlanForRequest(found)
      setFormDeviceType(found.device_type)
      if (found.device_model) setFormDeviceModel(found.device_model)
    }
  }

  // ── SUBMIT DEVICE REQUEST (REQUISITION TO ADMIN) ──
  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formDeviceName.trim()) {
      alert('Please enter a Device Name / Campus Allocation Label.')
      return
    }

    setSubmittingRequest(true)
    try {
      const selectedPlan = plans.find(p => p.id === formPlanId) || selectedPlanForRequest || plans[0]
      const durationDays = selectedPlan ? selectedPlan.duration : 365
      const amount = selectedPlan ? parseFloat(String(selectedPlan.amount)) : 2499
      const taxPercent = selectedPlan ? parseFloat(String(selectedPlan.tax_percent)) : 18
      const totalAmount = selectedPlan ? parseFloat(String(selectedPlan.total_amount)) : 2948.82

      const payload = {
        deviceName: formDeviceName.trim(),
        deviceType: formDeviceType.trim(),
        deviceModel: formDeviceModel.trim() || 'Standard Model',
        brand: formBrand.trim(),
        planName: selectedPlan ? selectedPlan.name : 'Standard Device Plan',
        durationDays,
        amount,
        taxPercent,
        totalAmount,
        imageUrl: selectedPlan?.image_url || '',
        contactPerson: formContactPerson.trim(),
        contactMobile: formContactMobile.trim(),
        deliveryAddress: formDeliveryAddress.trim(),
        remarks: formRemarks.trim()
      }

      const res = await fetch('/api/institute/device', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      const data = await res.json()
      if (data.success) {
        triggerToast(`Device request for "${payload.deviceName}" submitted to Admin for approval!`)
        setRequestModalOpen(false)
        await fetchData()
      } else {
        alert(data.error || 'Failed to submit device requisition request')
      }
    } catch (err) {
      console.error(err)
      alert('Network error while submitting device requisition request')
    } finally {
      setSubmittingRequest(false)
    }
  }

  // ── OPEN RECHARGE REQUEST MODAL ──
  const handleOpenRechargeModal = (dev?: DeviceRecord) => {
    if (dev) {
      setRechargeDeviceId(String(dev.id))
      setCustomDeviceName(dev.deviceName)
      setCustomDeviceType(dev.deviceType)
      setCustomDeviceSrNo(dev.deviceSrNo)
      setCustomSimNo(dev.simNo)
    } else if (activeRegisteredDevices.length > 0) {
      setRechargeDeviceId(String(activeRegisteredDevices[0].id))
      setCustomDeviceName(activeRegisteredDevices[0].deviceName)
      setCustomDeviceType(activeRegisteredDevices[0].deviceType)
      setCustomDeviceSrNo(activeRegisteredDevices[0].deviceSrNo)
      setCustomSimNo(activeRegisteredDevices[0].simNo)
    } else {
      setRechargeDeviceId('custom')
      setCustomDeviceName('')
      setCustomDeviceType('GPS')
      setCustomDeviceSrNo('')
      setCustomSimNo('')
    }

    if (plans.length > 0) {
      setRechargePlanId(plans[0].id)
    }
    setRechargeDescription('')
    setRechargeModalOpen(true)
  }

  // ── SUBMIT RECHARGE REQUEST TO ADMIN ──
  const handleSendRechargeSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!rechargePlanId) {
      alert('Please select a recharge plan')
      return
    }

    let devName = customDeviceName
    let devType = customDeviceType
    let devSrNo = customDeviceSrNo
    let sNo = customSimNo

    if (rechargeDeviceId && rechargeDeviceId !== 'custom') {
      const selectedDev = devicesList.find(d => String(d.id) === String(rechargeDeviceId))
      if (selectedDev) {
        devName = selectedDev.deviceName
        devType = selectedDev.deviceType
        devSrNo = selectedDev.deviceSrNo
        sNo = selectedDev.simNo
      }
    }

    if (!devName || !devSrNo) {
      alert('Please select a device to recharge')
      return
    }

    setSubmittingRecharge(true)
    try {
      const res = await fetch('/api/institute/device/recharge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deviceId: rechargeDeviceId,
          deviceName: devName,
          deviceType: devType,
          deviceSrNo: devSrNo,
          simNo: sNo,
          planId: rechargePlanId,
          description: rechargeDescription
        })
      })

      const data = await res.json()
      if (data.success) {
        triggerToast('Recharge request sent to Admin! Admin will verify and activate your device.')
        setRechargeModalOpen(false)
        await fetchData()
      } else {
        alert(data.error || 'Failed to submit recharge request')
      }
    } catch (err) {
      console.error(err)
      alert('Error submitting recharge request to admin')
    } finally {
      setSubmittingRecharge(false)
    }
  }

  const handleOpenDetails = (dev: DeviceRecord) => {
    setSelectedDevice(dev)
    setView('details')
  }

  // Export CSV
  const handleExportCSV = () => {
    if (devicesList.length === 0) {
      alert('No device records to export.')
      return
    }
    const headers = ['S.No.', 'Device Name', 'Device Type', 'Model', 'SIM No.', 'IMEI No.', 'Plan Name', 'Valid From', 'Valid To', 'Expiry Days', 'Status']
    const rows = devicesList.map((d, i) => [
      i + 1,
      `"${d.deviceName}"`,
      `"${d.deviceType}"`,
      `"${d.deviceModel}"`,
      `"${d.simNo}"`,
      `"${d.deviceSrNo}"`,
      `"${d.planName}"`,
      `"${d.validFrom}"`,
      `"${d.validTo}"`,
      d.expiryDays,
      `"${d.status}"`
    ])
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `institute_devices_${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="flex flex-col gap-6 w-full pb-14 animate-in fade-in duration-300">
      
      {/* ── TOP HEADER WITH TWO DISTINCT TABS: DEVICE REQUEST & DEVICE RECHARGE ── */}
      <div className="bg-white border rounded-2xl p-5 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-black text-slate-800">
              {view === 'list' 
                ? (activeTab === 'device-request' ? 'Device Request Portal' : 'Device Recharge Portal')
                : 'Device Details'}
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
              Cosmopolitan Inter
            </span>
          </div>
          <p className="text-xs text-slate-400 font-medium mt-0.5">
            {view === 'list' 
              ? (activeTab === 'device-request'
                  ? 'Select any hardware device and subscription plan configured by Main Admin to submit an official device request.'
                  : 'Manage active registered devices, monitor validity, and send recharge requests to Main Admin.')
              : `Managing ${selectedDevice?.deviceName || 'Device'} details and subscription plan`}
          </p>
        </div>

        {view === 'list' ? (
          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            
            {/* TWO DISTINCT MAIN TABS */}
            <div className="bg-slate-100 p-1 rounded-xl flex items-center border border-slate-200 text-xs font-bold">
              <button
                type="button"
                onClick={() => setActiveTab('device-request')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                  activeTab === 'device-request'
                    ? 'bg-white text-teal-700 shadow-xs font-black'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Cpu className="w-3.5 h-3.5" />
                <span>Device Request ({plans.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('device-recharge')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                  activeTab === 'device-recharge'
                    ? 'bg-white text-indigo-700 shadow-xs font-black'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Device Recharge ({activeRegisteredDevices.length})</span>
              </button>
            </div>

            {/* TAB ACTION BUTTONS */}
            {activeTab === 'device-request' ? (
              <button
                onClick={() => {
                  if (plans.length > 0) {
                    handleInitiateRequest(plans[0])
                  } else {
                    setRequestModalOpen(true)
                  }
                }}
                className="flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-bold shadow-md transition-all text-xs cursor-pointer shrink-0"
                title="Select Admin device and plan to submit a request"
              >
                <Plus className="w-4 h-4" />
                <span>+ Send Device Request</span>
              </button>
            ) : (
              <button
                onClick={() => handleOpenRechargeModal()}
                className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-md transition-all text-xs cursor-pointer shrink-0"
                title="Submit a recharge request for registered active device"
              >
                <Send className="w-3.5 h-3.5" />
                <span>+ Send Recharge Request</span>
              </button>
            )}

          </div>
        ) : (
          <button
            onClick={() => setView('list')}
            className="px-5 py-2.5 bg-white border text-slate-700 hover:bg-slate-50 rounded-xl font-bold shadow-sm transition-all text-xs cursor-pointer"
          >
            ← Back to Devices
          </button>
        )}
      </div>

      {/* ── LIST VIEW ── */}
      {view === 'list' && (
        <div className="bg-white border rounded-3xl p-6 shadow-sm space-y-6">
          
          {/* FILTER & SEARCH BAR */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 border-b pb-6 text-xs font-semibold text-slate-700">
            <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
              <div className="flex flex-col gap-1.5 w-full sm:w-56">
                <label className="text-slate-500 font-bold">Device Type</label>
                <select
                  value={deviceTypeFilter}
                  onChange={e => setDeviceTypeFilter(e.target.value)}
                  className="w-full px-4 py-2.5 border rounded-xl bg-white outline-none font-bold text-slate-700 focus:border-teal-500 cursor-pointer"
                >
                  <option value="">Select an Option (All Types)</option>
                  {deviceTypes.map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                  {deviceTypes.length === 0 && (
                    <>
                      <option value="GPS">GPS</option>
                      <option value="Finger Print Sensor">Finger Print Sensor</option>
                      <option value="Biometric Attendance">Biometric Attendance</option>
                      <option value="RFID Card Reader">RFID Card Reader</option>
                    </>
                  )}
                </select>
              </div>

              {activeTab === 'device-request' && (
                <div className="flex flex-col gap-1.5 w-full sm:w-40">
                  <label className="text-slate-500 font-bold">Catalog Layout</label>
                  <div className="flex border rounded-xl overflow-hidden bg-slate-50 p-0.5">
                    <button
                      type="button"
                      onClick={() => setCatalogDisplayMode('cards')}
                      className={`flex-1 py-1.5 text-center font-bold text-[11px] rounded-lg transition-colors cursor-pointer ${
                        catalogDisplayMode === 'cards' ? 'bg-white shadow-xs text-teal-700' : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Cards
                    </button>
                    <button
                      type="button"
                      onClick={() => setCatalogDisplayMode('table')}
                      className={`flex-1 py-1.5 text-center font-bold text-[11px] rounded-lg transition-colors cursor-pointer ${
                        catalogDisplayMode === 'table' ? 'bg-white shadow-xs text-teal-700' : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Table
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-end gap-3 w-full md:w-auto">
              <div className="relative flex-1 md:w-72">
                <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by Device Name, Model, Plan..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 border rounded-xl outline-none font-bold text-slate-700 placeholder-slate-400 text-xs focus:border-teal-500"
                />
              </div>
              <button
                type="button"
                onClick={handleExportCSV}
                title="Download CSV"
                className="w-10 h-10 border rounded-xl flex items-center justify-center bg-teal-50 text-teal-600 hover:bg-teal-100 border-teal-100 shadow-sm cursor-pointer transition-colors"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* ── TAB 1: DEVICE REQUEST (Catalog of Admin Devices/Plans + Requisitions) ── */}
          {/* ========================================================================= */}
          {activeTab === 'device-request' && (
            <div className="space-y-8">
              
              {/* SECTION 1A: ADMIN DEVICES & PLANS CATALOG */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-black text-slate-800 flex items-center gap-2">
                      <Cpu className="w-4 h-4 text-teal-600" />
                      <span>Available Hardware Devices &amp; Plans from Main Admin ({plans.length})</span>
                    </h2>
                    <p className="text-[11px] text-slate-400 font-semibold mt-0.5">
                      Select certified hardware devices and subscription plans configured by Main Admin to submit an official requisition
                    </p>
                  </div>
                </div>

                {loading ? (
                  <div className="py-20 text-center flex flex-col items-center justify-center gap-3 text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin text-teal-600" />
                    <span className="text-xs font-bold">Loading devices and plans from Main Admin...</span>
                  </div>
                ) : plans.length === 0 ? (
                  <div className="py-16 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                    <Cpu className="w-10 h-10 mx-auto text-slate-300 mb-2 stroke-[1.5]" />
                    <p className="text-sm font-bold text-slate-600">No devices or plans available from Main Admin.</p>
                    <p className="text-xs text-slate-400 mt-1">Main Admin has not added any device setups or plans yet.</p>
                  </div>
                ) : catalogDisplayMode === 'cards' ? (
                  /* CARDS VIEW */
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {plans.map(p => {
                      const baseAmt = parseFloat(String(p.amount || 0))
                      const taxVal = parseFloat(String(p.tax_percent || 18))
                      const totalAmt = parseFloat(String(p.total_amount || baseAmt * 1.18))

                      return (
                        <div
                          key={p.id}
                          className="bg-white border border-slate-200 hover:border-teal-400 rounded-3xl p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group relative overflow-hidden"
                        >
                          {/* Device Type & Duration Badge */}
                          <div className="flex items-start justify-between gap-3 mb-3">
                            <span className="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-teal-50 text-teal-700 border border-teal-100">
                              {p.device_type}
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-slate-100 text-slate-600">
                              {p.duration} Days Plan
                            </span>
                          </div>

                          {/* Image & Title */}
                          <div className="space-y-3">
                            <div className="w-full h-40 bg-slate-50 rounded-2xl overflow-hidden border border-slate-100 flex items-center justify-center relative">
                              {p.image_url ? (
                                <img
                                  src={p.image_url}
                                  alt={p.device_name}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                              ) : (
                                <div className="flex flex-col items-center justify-center text-slate-400 gap-1.5">
                                  <Cpu className="w-8 h-8 text-teal-600 stroke-[1.5]" />
                                  <span className="text-[10px] font-bold">Certified Hardware</span>
                                </div>
                              )}
                              <div className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-slate-900/70 text-white text-[10px] font-bold backdrop-blur-xs">
                                {p.device_model || 'Standard'}
                              </div>
                            </div>

                            <div>
                              <h3 className="text-sm font-black text-slate-900 leading-snug group-hover:text-teal-700 transition-colors">
                                {p.device_name || p.name}
                              </h3>
                              <p className="text-[11px] font-bold text-slate-500 mt-0.5 line-clamp-1">
                                Plan: {p.name}
                              </p>
                            </div>

                            <p className="text-[11px] text-slate-500 font-medium line-clamp-2 leading-relaxed">
                              {p.description || p.plan_description || 'Certified smart hardware bundled with cloud portal connectivity and priority replacement warranty.'}
                            </p>
                          </div>

                          {/* Plan Rate & Request Button Section */}
                          <div className="pt-4 mt-4 border-t border-slate-100 space-y-3">
                            <div className="flex items-baseline justify-between">
                              <div>
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Admin Plan Rate</span>
                                <div className="flex items-baseline gap-1.5">
                                  <span className="text-xl font-black text-slate-900">₹{totalAmt.toFixed(2)}</span>
                                  <span className="text-[10px] text-slate-400 font-bold">(incl. {taxVal}% GST)</span>
                                </div>
                              </div>
                              <div className="text-right">
                                <span className="text-[10px] text-slate-400 font-medium">Base: ₹{baseAmt.toFixed(0)}</span>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleInitiateRequest(p)}
                              className="w-full py-2.5 px-4 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-black text-xs shadow-md shadow-teal-600/20 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98]"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>Select &amp; Request Device</span>
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  /* TABLE VIEW */
                  <div className="overflow-x-auto rounded-xl border border-slate-200 text-xs font-semibold text-slate-700">
                    <table className="w-full text-center border-collapse">
                      <thead className="bg-slate-50 font-black text-slate-600 border-b">
                        <tr>
                          <th className="px-3 py-4 w-14">S. No.</th>
                          <th className="px-3 py-4 text-left">Device Name &amp; Model</th>
                          <th className="px-3 py-4">Device Type</th>
                          <th className="px-3 py-4">Plan Duration</th>
                          <th className="px-3 py-4 text-right">Base Price</th>
                          <th className="px-3 py-4 text-right">GST ({plans[0]?.tax_percent || 18}%)</th>
                          <th className="px-3 py-4 text-right font-black">Plan Fee</th>
                          <th className="px-3 py-4 w-36">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {plans.map((p, idx) => {
                          const baseAmt = parseFloat(String(p.amount || 0))
                          const taxVal = parseFloat(String(p.tax_percent || 18))
                          const totalAmt = parseFloat(String(p.total_amount || baseAmt * 1.18))
                          return (
                            <tr key={p.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/50 transition-colors">
                              <td className="px-3 py-3.5 text-slate-500 font-bold">{idx + 1}.</td>
                              <td className="px-3 py-3.5 text-left font-bold text-slate-800">
                                <div>{p.device_name || p.name}</div>
                                <div className="text-[10px] text-slate-400 font-medium">Model: {p.device_model || 'Standard'} • {p.name}</div>
                              </td>
                              <td className="px-3 py-3.5">
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-100">
                                  {p.device_type}
                                </span>
                              </td>
                              <td className="px-3 py-3.5 text-slate-700 font-bold">{p.duration} Days</td>
                              <td className="px-3 py-3.5 text-right text-slate-600">₹{baseAmt.toFixed(2)}</td>
                              <td className="px-3 py-3.5 text-right text-slate-400 text-[11px]">₹{(totalAmt - baseAmt).toFixed(2)}</td>
                              <td className="px-3 py-3.5 text-right font-black text-teal-700 text-sm">₹{totalAmt.toFixed(2)}</td>
                              <td className="px-3 py-3.5">
                                <button
                                  type="button"
                                  onClick={() => handleInitiateRequest(p)}
                                  className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-bold text-[11px] shadow-xs cursor-pointer flex items-center justify-center gap-1.5 mx-auto"
                                >
                                  <Send className="w-3 h-3" />
                                  <span>Request Device</span>
                                </button>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* SECTION 1B: SUBMITTED DEVICE REQUISITION REQUESTS */}
              <div className="space-y-4 pt-4 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-black text-slate-800 flex items-center gap-2">
                      <Clock className="w-4 h-4 text-amber-600" />
                      <span>Submitted Device Requisitions ({pendingDeviceRequests.length})</span>
                    </h2>
                    <p className="text-[11px] text-slate-400 font-semibold mt-0.5">
                      Requisitions submitted to Main Admin awaiting hardware dispatch and IMEI/SIM assignment
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-200 text-xs font-semibold text-slate-700">
                  <table className="w-full text-center border-collapse">
                    <thead className="bg-slate-50 font-black text-slate-600 border-b">
                      <tr>
                        <th className="px-3 py-3.5 w-14">S. No.</th>
                        <th className="px-3 py-3.5 text-left">Device Allocation &amp; Type</th>
                        <th className="px-3 py-3.5">Hardware Model</th>
                        <th className="px-3 py-3.5">Requested Plan</th>
                        <th className="px-3 py-3.5">Requisition Reference</th>
                        <th className="px-3 py-3.5">Requisition Status</th>
                        <th className="px-3 py-3.5 w-24">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pendingDeviceRequests.map((item, idx) => (
                        <tr key={item.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/50 transition-colors">
                          <td className="px-3 py-3.5 text-slate-500 font-bold">{idx + 1}.</td>
                          <td className="px-3 py-3.5 text-left font-bold text-slate-800">
                            <div>{item.deviceName}</div>
                            <span className="text-[10px] text-teal-700 font-bold px-1.5 py-0.2 rounded bg-teal-50 border border-teal-100 inline-block mt-0.5">
                              {item.deviceType}
                            </span>
                          </td>
                          <td className="px-3 py-3.5 text-slate-700 font-bold">{item.deviceModel || 'Standard'}</td>
                          <td className="px-3 py-3.5">
                            <div className="font-bold text-slate-800">{item.planName}</div>
                            <div className="text-[10px] text-slate-400">{item.durationDays} Days</div>
                          </td>
                          <td className="px-3 py-3.5 font-mono text-[11px] text-slate-600">
                            {item.transactionId || item.deviceSrNo}
                          </td>
                          <td className="px-3 py-3.5">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black bg-amber-50 text-amber-700 border border-amber-200">
                              <Clock className="w-3 h-3 text-amber-600 animate-spin" />
                              <span>PENDING ADMIN APPROVAL</span>
                            </span>
                          </td>
                          <td className="px-3 py-3.5">
                            <button
                              type="button"
                              onClick={() => handleOpenDetails(item)}
                              className="px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 border text-slate-600 text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                            >
                              <Eye className="w-3 h-3" />
                              <span>View</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                      {pendingDeviceRequests.length === 0 && (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-slate-400 font-medium">
                            No pending device requisitions. Click &quot;+ Send Device Request&quot; above to request a new hardware unit.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* ========================================================================= */}
          {/* ── TAB 2: DEVICE RECHARGE (Active Devices Ready for Recharge + History) ── */}
          {/* ========================================================================= */}
          {activeTab === 'device-recharge' && (
            <div className="space-y-8">
              
              {/* SECTION 2A: REGISTERED ACTIVE DEVICES READY FOR RECHARGE */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-black text-slate-800 flex items-center gap-2">
                      <RefreshCw className="w-4 h-4 text-indigo-600" />
                      <span>Active Registered Devices for Recharge ({activeRegisteredDevices.length})</span>
                    </h2>
                    <p className="text-[11px] text-slate-400 font-semibold mt-0.5">
                      Select any operating hardware device to send a subscription recharge request to Main Admin
                    </p>
                  </div>

                  {activeRegisteredDevices.length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleOpenRechargeModal()}
                      className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold cursor-pointer shadow-xs transition-colors"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Send Recharge Request</span>
                    </button>
                  )}
                </div>

                {loading ? (
                  <div className="py-20 text-center flex flex-col items-center justify-center gap-3 text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin text-indigo-600" />
                    <span className="text-xs font-bold">Loading active devices...</span>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-slate-200 text-xs font-semibold text-slate-700">
                    <table className="w-full text-center border-collapse">
                      <thead className="bg-slate-50 font-black text-slate-600 border-b">
                        <tr>
                          <th className="px-3 py-4 w-14">S. No.</th>
                          <th className="px-3 py-4 text-left">Device Allocation &amp; Type</th>
                          <th className="px-3 py-4">Hardware Model</th>
                          <th className="px-3 py-4">SIM &amp; Serial / IMEI</th>
                          <th className="px-3 py-4">Current Plan</th>
                          <th className="px-3 py-4">Validity</th>
                          <th className="px-3 py-4">Expiry Days</th>
                          <th className="px-3 py-4">Recharge Status</th>
                          <th className="px-3 py-4 w-36">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredActiveDevices.map((item, idx) => (
                          <tr key={item.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/50 transition-colors font-semibold">
                            <td className="px-3 py-3.5 text-slate-500 font-bold">{idx + 1}.</td>
                            <td className="px-3 py-3.5 text-left font-bold text-slate-800">
                              <div>{item.deviceName}</div>
                              <span className="text-[10px] text-teal-700 font-bold px-1.5 py-0.2 rounded bg-teal-50 border border-teal-100 inline-block mt-0.5">
                                {item.deviceType}
                              </span>
                            </td>
                            <td className="px-3 py-3.5 text-slate-700 font-bold">{item.deviceModel || 'Standard'}</td>
                            <td className="px-3 py-3.5 text-slate-700">
                              <div className="font-mono text-slate-800 font-bold">{item.deviceSrNo}</div>
                              <div className="text-[10px] text-slate-400 font-medium">+91 {item.simNo}</div>
                            </td>
                            <td className="px-3 py-3.5">
                              <div className="font-bold text-slate-800">{item.planName}</div>
                              <div className="text-[10px] text-slate-400">{item.durationDays} Days</div>
                            </td>
                            <td className="px-3 py-3.5 text-slate-500 leading-tight text-[11px]">
                              <div>{item.validFrom} – {item.validTo}</div>
                            </td>
                            <td className="px-3 py-3.5">
                              <span className={`px-2.5 py-0.5 rounded text-[10px] font-black border ${
                                item.expiryDays <= 5 ? 'bg-rose-50 text-rose-600 border-rose-100' :
                                item.expiryDays <= 30 ? 'bg-amber-50 text-amber-600 border-amber-100' :
                                'bg-emerald-50 text-emerald-600 border-emerald-100'
                              }`}>
                                {String(item.expiryDays).padStart(2, '0')} Days
                              </span>
                            </td>
                            <td className="px-3 py-3.5">
                              {item.rechargeStatus === 'Pending Verification' ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-amber-50 text-amber-700 border border-amber-200">
                                  <Clock className="w-3 h-3 text-amber-600 animate-spin" />
                                  <span>Recharge Pending</span>
                                </span>
                              ) : (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-100">
                                  Active
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-3.5">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleOpenDetails(item)}
                                  className="w-7 h-7 rounded-lg bg-slate-50 hover:bg-slate-100 border text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
                                  title="View Device Details"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenRechargeModal(item)}
                                  className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[10px] font-bold transition-colors cursor-pointer flex items-center gap-1"
                                  title="Send Recharge Request to Admin"
                                >
                                  <Send className="w-3 h-3 text-indigo-600" />
                                  <span>Recharge</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                        {filteredActiveDevices.length === 0 && (
                          <tr>
                            <td colSpan={9} className="py-12 text-center text-slate-400 font-bold">
                              <div className="flex flex-col items-center justify-center gap-2">
                                <Cpu className="w-9 h-9 text-slate-300 stroke-[1.5]" />
                                <span className="text-slate-600 text-sm">No active registered devices found.</span>
                                <p className="text-xs text-slate-400 max-w-sm">
                                  You do not have any active hardware units operating yet. Go to the Device Request tab to request devices from Admin.
                                </p>
                                <button
                                  type="button"
                                  onClick={() => setActiveTab('device-request')}
                                  className="mt-2 px-4 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold cursor-pointer shadow-sm"
                                >
                                  Go to Device Request Tab →
                                </button>
                              </div>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* SECTION 2B: RECHARGE REQUESTS & VERIFICATION HISTORY */}
              <div className="space-y-4 pt-4 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-black text-slate-800 flex items-center gap-2">
                      <Clock className="w-4 h-4 text-indigo-600" />
                      <span>Recharge Requests History ({rechargeRequests.length})</span>
                    </h2>
                    <p className="text-[11px] text-slate-400 font-semibold mt-0.5">
                      Status of device subscription renewal requests submitted to Main Admin
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-200 text-xs font-semibold text-slate-700">
                  <table className="w-full text-center border-collapse">
                    <thead className="bg-slate-50 font-black text-slate-600 border-b">
                      <tr>
                        <th className="px-3 py-3.5 w-14">S. No.</th>
                        <th className="px-3 py-3.5 text-left">Device Name &amp; Type</th>
                        <th className="px-3 py-3.5">Device Serial / IMEI</th>
                        <th className="px-3 py-3.5">Plan Duration</th>
                        <th className="px-3 py-3.5 text-right">Plan Fee</th>
                        <th className="px-3 py-3.5">Submitted On</th>
                        <th className="px-3 py-3.5">Admin Verification Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rechargeRequests.map((req, idx) => (
                        <tr key={req.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/50 transition-colors">
                          <td className="px-3 py-3.5 text-slate-500 font-bold">{idx + 1}.</td>
                          <td className="px-3 py-3.5 text-left font-bold text-slate-800">
                            <div>{req.device_name}</div>
                            <span className="text-[10px] text-indigo-700 font-bold px-1.5 py-0.2 rounded bg-indigo-50 border border-indigo-100 inline-block mt-0.5">
                              {req.device_type}
                            </span>
                          </td>
                          <td className="px-3 py-3.5 font-mono text-slate-700 font-bold">{req.imei_no}</td>
                          <td className="px-3 py-3.5 text-slate-800 font-bold">{req.plan_duration}</td>
                          <td className="px-3 py-3.5 text-right font-black text-indigo-700">
                            ₹{parseFloat(String(req.total_amount || req.amount || 0)).toFixed(2)}
                          </td>
                          <td className="px-3 py-3.5 text-slate-500 text-[11px]">
                            {req.created_at_formatted || (req.created_at ? new Date(req.created_at).toLocaleDateString('en-GB') : '-')}
                          </td>
                          <td className="px-3 py-3.5">
                            {req.verified ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <CheckCircle className="w-3 h-3 text-emerald-600" />
                                <span>VERIFIED &amp; ACTIVATED</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black bg-amber-50 text-amber-700 border border-amber-200">
                                <Clock className="w-3 h-3 text-amber-600 animate-spin" />
                                <span>PENDING ADMIN VERIFICATION</span>
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                      {rechargeRequests.length === 0 && (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-slate-400 font-medium">
                            No recharge requests submitted yet. Click &quot;+ Send Recharge Request&quot; to renew subscriptions.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

        </div>
      )}

      {/* ── DETAILS VIEW ── */}
      {view === 'details' && selectedDevice && (
        <div className="space-y-6 text-xs font-semibold text-slate-700">
          
          <div className="bg-white border rounded-3xl p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h2 className="text-sm font-black text-slate-800">Device Specifications &amp; Identification</h2>
                <p className="text-[11px] text-slate-400 font-medium">Requisition and hardware status for this device</p>
              </div>
              <div className="flex items-center gap-2">
                {selectedDevice.status === 'Pending Approval' || selectedDevice.status === 'Requested' ? (
                  <span className="px-3 py-1 rounded-full text-[10px] font-black bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-600 animate-spin" />
                    <span>REQUISITION PENDING ADMIN APPROVAL</span>
                  </span>
                ) : (
                  <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center gap-1.5">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                    <span>ACTIVE</span>
                  </span>
                )}
              </div>
            </div>

            {/* Banner if pending */}
            {(selectedDevice.status === 'Pending Approval' || selectedDevice.status === 'Requested') && (
              <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 flex items-start gap-3 text-xs">
                <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-black text-amber-900">Device Requisition Submitted to Admin</div>
                  <p className="text-amber-800 font-medium leading-relaxed">
                    This requisition is currently under review by the Main Admin team. Hardware configuration, SIM activation, and IMEI assignment will be updated upon admin approval and dispatch.
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="flex flex-col gap-1.5">
                <label className="text-slate-400 font-bold">Brand</label>
                <input type="text" readOnly value={selectedDevice.brand || 'Academy Setu Tech'} className="w-full px-3 py-2 border rounded-lg bg-slate-50 font-bold text-slate-600 outline-none" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-slate-400 font-bold">Device Type</label>
                <input type="text" readOnly value={selectedDevice.deviceType} className="w-full px-3 py-2 border rounded-lg bg-slate-50 font-bold text-slate-600 outline-none" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-slate-400 font-bold">Hardware Model</label>
                <input type="text" readOnly value={selectedDevice.deviceModel || 'Standard'} className="w-full px-3 py-2 border rounded-lg bg-slate-50 font-bold text-slate-600 outline-none" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-slate-400 font-bold">Device Name / Allocation</label>
                <input type="text" readOnly value={selectedDevice.deviceName} className="w-full px-3 py-2 border rounded-lg bg-slate-50 font-bold text-slate-600 outline-none" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="flex flex-col gap-1.5">
                <label className="text-slate-400 font-bold">Device IMEI / Serial No.</label>
                <input type="text" readOnly value={selectedDevice.deviceSrNo} className="w-full px-3 py-2 border rounded-lg bg-slate-50 font-bold text-slate-600 outline-none" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-slate-400 font-bold">SIM IMEI No.</label>
                <input type="text" readOnly value={selectedDevice.simImei} className="w-full px-3 py-2 border rounded-lg bg-slate-50 font-bold text-slate-600 outline-none" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-slate-400 font-bold">SIM Phone Number</label>
                <input type="text" readOnly value={selectedDevice.simNo.startsWith('Pending') ? 'Pending Assignment' : '+91 ' + selectedDevice.simNo} className="w-full px-3 py-2 border rounded-lg bg-slate-50 font-bold text-slate-600 outline-none" />
              </div>
            </div>

            {/* Requisition Contact & Campus Details */}
            {(selectedDevice.contactPerson || selectedDevice.deliveryAddress || selectedDevice.remarks) && (
              <div className="border-t pt-4 space-y-3">
                <h3 className="text-xs font-black text-slate-800">Requisition &amp; Campus Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  {selectedDevice.contactPerson && (
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">Contact Person</span>
                      <span className="font-bold text-slate-800">{selectedDevice.contactPerson}</span>
                      {selectedDevice.contactMobile && <span className="text-[11px] text-slate-500 block">({selectedDevice.contactMobile})</span>}
                    </div>
                  )}
                  {selectedDevice.deliveryAddress && (
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">Campus Location / Address</span>
                      <span className="font-bold text-slate-800">{selectedDevice.deliveryAddress}</span>
                    </div>
                  )}
                  {selectedDevice.remarks && (
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase">Notes / Purpose</span>
                      <span className="font-medium text-slate-700">{selectedDevice.remarks}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Quick Actions */}
            <div className="border-t pt-4 flex items-center justify-between">
              <div className="text-xs font-bold text-slate-500">
                {selectedDevice.status === 'Active' ? (
                  <>Plan Expiry: <span className="text-slate-800 font-black">{selectedDevice.validTo}</span> ({selectedDevice.expiryDays} days remaining)</>
                ) : (
                  <>Requisition Reference: <span className="font-mono font-bold text-slate-800">{selectedDevice.transactionId}</span></>
                )}
              </div>
              {selectedDevice.status === 'Active' && (
                <button
                  type="button"
                  onClick={() => handleOpenRechargeModal(selectedDevice)}
                  className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-md transition-colors cursor-pointer text-xs flex items-center gap-2"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Recharge Request to Admin</span>
                </button>
              )}
            </div>
          </div>

          {/* Current Plan table */}
          <div className="bg-white border rounded-3xl p-6 shadow-sm space-y-6">
            <h2 className="text-xs font-black text-[#1b3a60] border-b pb-2">Associated Admin Subscription Plan</h2>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-center border-collapse">
                <thead className="bg-slate-50 font-black text-slate-600 border-b">
                  <tr>
                    <th className="px-3 py-3">Plan Name</th>
                    <th className="px-3 py-3">Duration</th>
                    <th className="px-3 py-3">Plan Rate</th>
                    <th className="px-3 py-3">Requisition Status</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="font-semibold text-slate-700">
                    <td className="px-3 py-3 font-bold text-slate-800">{selectedDevice.planName}</td>
                    <td className="px-3 py-3 font-bold">{selectedDevice.durationDays} Days</td>
                    <td className="px-3 py-3 font-black text-teal-700">₹{selectedDevice.totalAmount ? selectedDevice.totalAmount.toFixed(2) : selectedDevice.amount.toFixed(2)}</td>
                    <td className="px-3 py-3">
                      <span className={`px-2.5 py-0.5 rounded text-[10px] font-black border ${
                        selectedDevice.status === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}>
                        {selectedDevice.status}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* ── MODAL 1: DEVICE REQUEST MODAL (No purchase option, only select & request) ── */}
      {/* ========================================================================= */}
      {requestModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white border rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 text-xs font-semibold text-slate-700 animate-in zoom-in-95 duration-200 relative">
            
            <button
              onClick={() => setRequestModalOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="border-b pb-3 mb-5">
              <h2 className="text-base font-black text-[#1b3a60] flex items-center gap-2">
                <Cpu className="w-5 h-5 text-teal-600" />
                <span>Request Device from Main Admin</span>
              </h2>
              <p className="text-[11px] text-slate-400 font-medium">
                Select certified hardware device and subscription plan configured by Main Admin to submit an official requisition.
              </p>
            </div>

            <form onSubmit={handleRequestSubmit} className="space-y-6">
              
              {/* STEP 1: SELECT DEVICE FROM MAIN ADMIN */}
              <div className="p-4 rounded-2xl bg-teal-50/50 border border-teal-100 space-y-4">
                <div className="flex items-center gap-2 text-teal-800 font-black text-xs uppercase tracking-wider">
                  <Cpu className="w-4 h-4 text-teal-600" />
                  <span>Step 1: Choose Hardware Device (Added by Main Admin)</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5 md:col-span-2">
                    <label className="text-slate-600 font-bold">Select Admin Device <span className="text-red-500">*</span></label>
                    <select
                      value={selectedDeviceSetupId}
                      onChange={e => handleDeviceSetupChange(e.target.value)}
                      className="w-full px-3 py-2.5 border rounded-xl bg-white outline-none font-bold text-slate-800 focus:border-teal-500 cursor-pointer"
                      required
                    >
                      <option value="">-- Select Certified Hardware Device --</option>
                      {availableAdminDevices.map(d => (
                        <option key={d.id} value={d.id}>
                          {d.name} ({d.model} • {d.device_type})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-slate-600 font-bold">Device Type</label>
                    <input
                      type="text"
                      readOnly
                      value={formDeviceType}
                      className="w-full px-3 py-2 border rounded-xl bg-slate-100 font-bold text-slate-700 outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-slate-600 font-bold">Hardware Model</label>
                    <input
                      type="text"
                      readOnly
                      value={formDeviceModel}
                      className="w-full px-3 py-2 border rounded-xl bg-slate-100 font-bold text-slate-700 outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* STEP 2: SELECT PLAN FROM MAIN ADMIN */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <div className="flex items-center gap-2 text-slate-800 font-black text-xs uppercase tracking-wider">
                  <Tag className="w-4 h-4 text-teal-600" />
                  <span>Step 2: Choose Subscription Plan (Added by Main Admin)</span>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-600 font-bold">Select Plan <span className="text-red-500">*</span></label>
                  <select
                    value={formPlanId}
                    onChange={e => handlePlanSelectionChange(e.target.value)}
                    className="w-full px-3 py-2.5 border rounded-xl bg-white outline-none font-bold text-slate-800 focus:border-teal-500 cursor-pointer"
                    required
                  >
                    <option value="">-- Select Subscription Plan --</option>
                    {plansForSelectedDevice.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.duration} Days • Plan Fee: ₹{parseFloat(String(p.total_amount || p.amount)).toFixed(0)})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Plan Highlights */}
                {(() => {
                  const curr = plans.find(p => p.id === formPlanId) || selectedPlanForRequest
                  if (!curr) return null
                  const base = parseFloat(String(curr.amount || 0))
                  const tax = parseFloat(String(curr.tax_percent || 18))
                  const total = parseFloat(String(curr.total_amount || base * 1.18))

                  return (
                    <div className="bg-white rounded-xl p-3.5 border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                      <div>
                        <div className="font-black text-slate-800 text-sm">{curr.name}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{curr.plan_description || curr.description || 'Includes cloud server connectivity and standard support'}</div>
                        <span className="inline-block mt-1.5 px-2 py-0.5 rounded bg-teal-50 text-teal-700 font-bold text-[10px]">
                          Validity: {curr.duration} Days
                        </span>
                      </div>
                      <div className="sm:text-right shrink-0">
                        <span className="text-[10px] text-slate-400 block">Base: ₹{base.toFixed(0)} + {tax}% GST</span>
                        <div className="text-base font-black text-teal-700">₹{total.toFixed(2)}</div>
                      </div>
                    </div>
                  )
                })()}
              </div>

              {/* STEP 3: REQUISITION & CAMPUS ALLOCATION */}
              <fieldset className="space-y-4">
                <legend className="text-xs font-black text-slate-800 border-b pb-1 w-full flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-teal-600" />
                  <span>Step 3: Requisition &amp; Campus Deployment Details</span>
                </legend>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-slate-600 font-bold">Device Allocation / Campus Label <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      placeholder="e.g. School Bus 01, Main Gate RFID, Reception Biometric"
                      value={formDeviceName}
                      onChange={e => setFormDeviceName(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl outline-none font-bold bg-white focus:border-teal-500"
                      required
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-slate-600 font-bold">Requisition Quantity</label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={formQuantity}
                      onChange={e => setFormQuantity(parseInt(e.target.value) || 1)}
                      className="w-full px-3 py-2 border rounded-xl outline-none font-bold bg-white focus:border-teal-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-slate-600 font-bold">Contact Person Name</label>
                    <input
                      type="text"
                      value={formContactPerson}
                      onChange={e => setFormContactPerson(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl outline-none font-bold bg-white focus:border-teal-500"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-slate-600 font-bold">Contact Mobile Number</label>
                    <input
                      type="text"
                      value={formContactMobile}
                      onChange={e => setFormContactMobile(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl outline-none font-bold bg-white focus:border-teal-500"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-600 font-bold">Campus Delivery / Installation Location</label>
                  <input
                    type="text"
                    value={formDeliveryAddress}
                    onChange={e => setFormDeliveryAddress(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl outline-none font-bold bg-white focus:border-teal-500"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-600 font-bold">Notes / Requirements for Admin (Optional)</label>
                  <textarea
                    placeholder="Specify any special mounting, vehicle details, or installation instructions for Main Admin..."
                    value={formRemarks}
                    onChange={e => setFormRemarks(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl outline-none font-bold bg-white h-16 resize-none focus:border-teal-500"
                  />
                </div>
              </fieldset>

              {/* ACTIONS */}
              <div className="flex justify-end gap-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => setRequestModalOpen(false)}
                  className="px-6 py-2.5 bg-white border border-slate-200 text-slate-600 rounded-xl font-bold shadow-xs cursor-pointer hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingRequest}
                  className="px-8 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-black shadow-md cursor-pointer transition-colors flex items-center gap-2 disabled:opacity-50"
                >
                  {submittingRequest ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Submitting Request...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Submit Device Request to Admin</span>
                    </>
                  )}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ── MODAL 2: SEND RECHARGE REQUEST MODAL (No purchase, select device & plan) ── */}
      {/* ========================================================================= */}
      {rechargeModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white border rounded-3xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 text-xs font-semibold text-slate-700 animate-in zoom-in-95 duration-200 relative">
            <button
              onClick={() => setRechargeModalOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="border-b pb-3 mb-5">
              <h2 className="text-base font-black text-[#1b3a60] flex items-center gap-2">
                <Send className="w-5 h-5 text-indigo-600" />
                <span>Send Recharge Request to Admin</span>
              </h2>
              <p className="text-[11px] text-slate-400 font-medium">
                Select your device and subscription plan configured by Main Admin to submit a recharge request.
              </p>
            </div>

            <form onSubmit={handleSendRechargeSubmit} className="space-y-5">
              
              {/* STEP 1: SELECT DEVICE TO RECHARGE */}
              <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div className="text-slate-800 font-black text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <Cpu className="w-4 h-4 text-indigo-600" />
                  <span>Step 1: Select Device to Recharge</span>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-600 font-bold">Select from Registered Devices <span className="text-red-500">*</span></label>
                  <select
                    value={rechargeDeviceId}
                    onChange={e => {
                      const val = e.target.value
                      setRechargeDeviceId(val)
                      const found = devicesList.find(d => String(d.id) === val)
                      if (found) {
                        setCustomDeviceName(found.deviceName)
                        setCustomDeviceType(found.deviceType)
                        setCustomDeviceSrNo(found.deviceSrNo)
                        setCustomSimNo(found.simNo)

                        // Auto preselect matching plan for this device
                        const matchedPlan = plans.find(p => 
                          (p.device_name && p.device_name.toLowerCase() === found.deviceName.toLowerCase()) ||
                          (p.device_type && p.device_type.toLowerCase() === found.deviceType.toLowerCase())
                        )
                        if (matchedPlan) setRechargePlanId(matchedPlan.id)
                      }
                    }}
                    className="w-full px-3 py-2.5 border rounded-xl bg-white outline-none font-bold text-slate-800 focus:border-indigo-500 cursor-pointer"
                    required
                  >
                    {activeRegisteredDevices.map(d => (
                      <option key={d.id} value={d.id}>
                        {d.deviceName} ({d.deviceType} • IMEI: {d.deviceSrNo})
                      </option>
                    ))}
                    {activeRegisteredDevices.length === 0 && (
                      <option value="">No active devices found</option>
                    )}
                    <option value="custom">+ Specify Device Details Manually</option>
                  </select>
                </div>

                {/* Device Details Preview */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] text-slate-500 font-bold">Device Name / Allocation</label>
                    <input
                      type="text"
                      placeholder="e.g. Bus 01 GPS Tracker"
                      value={customDeviceName}
                      onChange={e => setCustomDeviceName(e.target.value)}
                      readOnly={rechargeDeviceId !== 'custom'}
                      className={`w-full px-3 py-2 border rounded-xl font-bold ${rechargeDeviceId !== 'custom' ? 'bg-slate-100 text-slate-600' : 'bg-white'}`}
                      required
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] text-slate-500 font-bold">Device IMEI / Serial No.</label>
                    <input
                      type="text"
                      placeholder="e.g. 1234567890"
                      value={customDeviceSrNo}
                      onChange={e => setCustomDeviceSrNo(e.target.value)}
                      readOnly={rechargeDeviceId !== 'custom'}
                      className={`w-full px-3 py-2 border rounded-xl font-bold ${rechargeDeviceId !== 'custom' ? 'bg-slate-100 text-slate-600' : 'bg-white'}`}
                      required
                    />
                  </div>
                </div>
              </div>

              {/* STEP 2: SELECT RECHARGE PLAN ADDED BY ADMIN */}
              <div className="space-y-3 bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100">
                <div className="text-indigo-900 font-black text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <Tag className="w-4 h-4 text-indigo-600" />
                  <span>Step 2: Choose Recharge Plan (Added by Main Admin)</span>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-600 font-bold">Select Recharge Plan <span className="text-red-500">*</span></label>
                  <select
                    value={rechargePlanId}
                    onChange={e => setRechargePlanId(e.target.value)}
                    className="w-full px-3 py-2.5 border rounded-xl bg-white outline-none font-bold text-slate-800 focus:border-indigo-500 cursor-pointer"
                    required
                  >
                    {plansForRechargeModal.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.duration} Days • Plan Fee: ₹{parseFloat(String(p.total_amount || p.amount)).toFixed(0)})
                      </option>
                    ))}
                  </select>
                </div>

                {currentSelectedRechargePlan && (
                  <div className="bg-white rounded-xl p-3 border border-indigo-200 flex items-center justify-between text-xs">
                    <div>
                      <span className="text-slate-400 font-medium block">Duration: {currentSelectedRechargePlan.duration} Days</span>
                      <span className="font-bold text-slate-800">{currentSelectedRechargePlan.name}</span>
                      <span className="text-[10px] text-slate-500 block mt-0.5">{currentSelectedRechargePlan.plan_description || currentSelectedRechargePlan.description || 'Subscription extension & server connectivity'}</span>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-[10px] text-slate-400">
                        Base: ₹{parseFloat(String(currentSelectedRechargePlan.amount)).toFixed(0)} + GST ({currentSelectedRechargePlan.tax_percent}%)
                      </span>
                      <div className="text-sm font-black text-indigo-700">
                        ₹{parseFloat(String(currentSelectedRechargePlan.total_amount || currentSelectedRechargePlan.amount)).toFixed(2)}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* STEP 3: MESSAGE / NOTES (NO PAYMENT FIELDS) */}
              <div className="space-y-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-600 font-bold">Recharge Notes / Message for Admin (Optional)</label>
                  <textarea
                    placeholder="Enter any specific renewal instructions or campus details for Main Admin..."
                    value={rechargeDescription}
                    onChange={e => setRechargeDescription(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl outline-none font-bold bg-white h-20 resize-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* ACTION BUTTONS */}
              <div className="flex justify-end gap-3 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setRechargeModalOpen(false)}
                  className="px-5 py-2.5 bg-white border border-slate-200 text-slate-600 rounded-xl font-bold cursor-pointer hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingRecharge}
                  className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-black shadow-md cursor-pointer transition-colors flex items-center gap-2 disabled:opacity-50"
                >
                  {submittingRecharge ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Sending to Admin...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Submit Recharge Request to Admin</span>
                    </>
                  )}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* TOAST ALERT */}
      {toastOpen && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 animate-in slide-in-from-bottom-5 duration-300">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="text-xs font-bold">{toastMsg}</span>
        </div>
      )}
    </div>
  )
}
