<script setup>
import { ref, computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { 
  FileText, 
  TrendingUp, 
  CheckCircle, 
  Clock, 
  XCircle, 
  Plane,
  Download,
  Filter,
  BarChart3,
  PieChart,
  Calendar
} from 'lucide-vue-next'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

const authStore = useAuthStore()

// Status colors mapping
const statusMap = {
  'ACTIVE': { label: 'نشطة', color: 'bg-emerald-50 text-emerald-700 border-emerald-100', icon: CheckCircle },
  'ONGOING': { label: 'نشطة', color: 'bg-emerald-50 text-emerald-700 border-emerald-100', icon: CheckCircle },
  'PENDING': { label: 'قيد الانتظار', color: 'bg-amber-50 text-amber-700 border-amber-100', icon: Clock },
  'PLANNED': { label: 'مجدولة', color: 'bg-amber-50 text-amber-700 border-amber-100', icon: Clock },
  'SCHEDULED': { label: 'مجدولة', color: 'bg-amber-50 text-amber-700 border-amber-100', icon: Clock },
  'CANCELLED': { label: 'ملغاة', color: 'bg-red-50 text-red-700 border-red-100', icon: XCircle },
  'COMPLETED': { label: 'مكتملة', color: 'bg-blue-50 text-blue-700 border-blue-100', icon: CheckCircle }
}

import { useTripsStore } from '@/stores/trips'
import { storeToRefs } from 'pinia'
import { onMounted } from 'vue'

const tripsStore = useTripsStore()
const { trips } = storeToRefs(tripsStore)

onMounted(() => {
    tripsStore.fetchTrips()
})

// Real Data for Reports
const reportData = computed(() => {
    const allTrips = trips.value || []
    
    return {
      totalTrips: allTrips.length,
      activeTrips: allTrips.filter(t => t.status === 'ONGOING' || t.status === 'ACTIVE').length,
      completedTrips: allTrips.filter(t => t.status === 'COMPLETED').length,
      cancelledTrips: allTrips.filter(t => t.status === 'CANCELLED').length,
      recentTrips: allTrips.map(trip => ({
        id: trip.id,
        flight: trip.flight_number || 'N/A',
        route: trip.route || 'غير محدد',
        status: trip.status, // Map status to match styles in template
        date: trip.start_date,
        passengerCount: trip.bookings_count || 0
      }))
    }
})

const getStatusDetails = (status) => statusMap[status] || statusMap['PENDING']

</script>

<template>
  <div class="p-6 lg:p-12 max-w-[1700px] mx-auto space-y-10 bg-[#FDFCF5]/5 min-h-screen animate-in fade-in duration-700" dir="rtl">
    
    <!-- HEADER -->
    <div class="flex flex-col md:flex-row md:items-end justify-between gap-8 pb-8 border-b border-[#E6D2B5]/30">
      <div class="space-y-4">
        <div class="flex items-center gap-2">
            <div class="h-1 w-8 bg-[#D4AF37] rounded-full"></div>
            <p class="text-[10px] font-black text-[#8D6E63] uppercase tracking-[0.3em] leading-none">Trip Intelligence & Analytics</p>
        </div>
        <h2 class="text-4xl font-black text-[#3E2723] leading-none tracking-tighter">تقارير حالات الرحلات</h2>
        <p class="text-[#8D6E63] font-bold text-sm">متابعة دقيقة لحالة البرامج والرحلات الجارية بمستويات إحصائية متقدمة</p>
      </div>

      <div class="flex items-center gap-3">
        <Button variant="outline" class="h-12 rounded-2xl border-[#E6D2B5] text-[#3E2723] font-black text-xs gap-2 px-6">
            <Download class="h-4 w-4" /> تصدير البيانات (PDF)
        </Button>
        <Button class="bg-[#3E2723] hover:bg-black text-[#E6D2B5] rounded-2xl h-12 px-8 shadow-lg font-black text-sm transition-all hover:scale-105 active:scale-95 flex items-center gap-2">
            <Filter class="h-4 w-4" /> تصفية النتائج
        </Button>
      </div>
    </div>

    <!-- METRICS GRID -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card class="bg-white/40 backdrop-blur-xl border-[#E6D2B5]/40 rounded-[2.5rem] shadow-xl hover:shadow-2xl transition-all duration-500 overflow-hidden relative group">
            <div class="absolute top-0 right-0 w-24 h-24 bg-[#E6D2B5]/5 rounded-bl-full -mr-8 -mt-8 transition-all group-hover:scale-110"></div>
            <CardContent class="p-8 space-y-6">
                <div class="flex items-center justify-between">
                    <div class="h-14 w-14 rounded-2xl bg-[#3E2723] flex items-center justify-center shadow-lg">
                        <Plane class="h-7 w-7 text-[#D4AF37]" />
                    </div>
                    <Badge variant="outline" class="border-[#D4AF37]/20 text-[#D4AF37] font-black text-[10px] bg-[#D4AF37]/5">+12.5%</Badge>
                </div>
                <div>
                    <p class="text-[10px] font-black text-[#C3A988] uppercase tracking-widest mb-1">إجمالي الرحلات</p>
                    <h3 class="text-4xl font-black text-[#3E2723]">{{ reportData.totalTrips }}</h3>
                </div>
            </CardContent>
        </Card>

        <Card class="bg-white/40 backdrop-blur-xl border-[#E6D2B5]/40 rounded-[2.5rem] shadow-xl hover:shadow-2xl transition-all duration-500 overflow-hidden relative group">
            <CardContent class="p-8 space-y-6">
                <div class="flex items-center justify-between">
                    <div class="h-14 w-14 rounded-2xl bg-emerald-500 flex items-center justify-center shadow-lg">
                        <TrendingUp class="h-7 w-7 text-white" />
                    </div>
                    <Badge variant="outline" class="border-emerald-500/20 text-emerald-600 font-black text-[10px] bg-emerald-500/5">جارية الآن</Badge>
                </div>
                <div>
                    <p class="text-[10px] font-black text-[#C3A988] uppercase tracking-widest mb-1">الرحلات النشطة</p>
                    <h3 class="text-4xl font-black text-[#3E2723]">{{ reportData.activeTrips }}</h3>
                </div>
            </CardContent>
        </Card>

        <Card class="bg-white/40 backdrop-blur-xl border-[#E6D2B5]/40 rounded-[2.5rem] shadow-xl hover:shadow-2xl transition-all duration-500 overflow-hidden relative group">
            <CardContent class="p-8 space-y-6">
                <div class="flex items-center justify-between">
                    <div class="h-14 w-14 rounded-2xl bg-blue-500 flex items-center justify-center shadow-lg">
                        <CheckCircle class="h-7 w-7 text-white" />
                    </div>
                    <Badge variant="outline" class="border-blue-500/20 text-blue-600 font-black text-[10px] bg-blue-500/5">تمت بنجاح</Badge>
                </div>
                <div>
                    <p class="text-[10px] font-black text-[#C3A988] uppercase tracking-widest mb-1">الرحلات المكتملة</p>
                    <h3 class="text-4xl font-black text-[#3E2723]">{{ reportData.completedTrips }}</h3>
                </div>
            </CardContent>
        </Card>

        <Card class="bg-white/40 backdrop-blur-xl border-[#E6D2B5]/40 rounded-[2.5rem] shadow-xl hover:shadow-2xl transition-all duration-500 overflow-hidden relative group">
            <CardContent class="p-8 space-y-6">
                <div class="flex items-center justify-between">
                    <div class="h-14 w-14 rounded-2xl bg-red-500 flex items-center justify-center shadow-lg">
                        <XCircle class="h-7 w-7 text-white" />
                    </div>
                    <Badge variant="outline" class="border-red-500/20 text-red-600 font-black text-[10px] bg-red-500/5">تم الإلغاء</Badge>
                </div>
                <div>
                    <p class="text-[10px] font-black text-[#C3A988] uppercase tracking-widest mb-1">الرحلات الملغاة</p>
                    <h3 class="text-4xl font-black text-[#3E2723]">{{ reportData.cancelledTrips }}</h3>
                </div>
            </CardContent>
        </Card>
    </div>

    <!-- MAIN REPORT TABLE & CHARTS SKELETON -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <!-- Trip Status List -->
        <Card class="lg:col-span-2 bg-white/40 backdrop-blur-xl border-[#E6D2B5]/40 rounded-[3rem] shadow-2xl overflow-hidden">
            <CardHeader class="p-10 border-b border-[#E6D2B5]/20 bg-white/20">
                <div class="flex items-center gap-4">
                    <FileText class="h-6 w-6 text-[#D4AF37]" />
                    <div>
                        <CardTitle class="text-2xl font-black text-[#3E2723]">سجل حالات الرحلات</CardTitle>
                        <CardDescription class="text-[#8D6E63] font-bold">عرض تفصيلي لآخر الحركات والتحديثات على الرحلات</CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent class="p-0">
                <div class="overflow-x-auto">
                    <table class="w-full text-right border-collapse">
                        <thead>
                            <tr class="bg-[#3E2723]/5">
                                <th class="p-6 font-black text-[11px] text-[#3E2723] uppercase tracking-widest border-b border-[#E6D2B5]/20">رقم الرحلة</th>
                                <th class="p-6 font-black text-[11px] text-[#3E2723] uppercase tracking-widest border-b border-[#E6D2B5]/20">المسار</th>
                                <th class="p-6 font-black text-[11px] text-[#3E2723] uppercase tracking-widest border-b border-[#E6D2B5]/20">تاريخ الانطلاق</th>
                                <th class="p-6 font-black text-[11px] text-[#3E2723] uppercase tracking-widest border-b border-[#E6D2B5]/20">عدد المعتمرين</th>
                                <th class="p-6 font-black text-[11px] text-[#3E2723] uppercase tracking-widest border-b border-[#E6D2B5]/20 text-center">الحالة</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-[#E6D2B5]/10">
                            <tr v-for="trip in reportData.recentTrips" :key="trip.id" class="hover:bg-white/60 transition-colors group">
                                <td class="p-6">
                                    <div class="flex items-center gap-3">
                                        <div class="h-10 w-10 rounded-xl bg-white flex items-center justify-center border border-[#E6D2B5]/40 text-[#3E2723] font-black shadow-sm">{{ trip.flight }}</div>
                                    </div>
                                </td>
                                <td class="p-6 font-black text-[#3E2723] text-sm">{{ trip.route }}</td>
                                <td class="p-6 font-bold text-[#8D6E63] text-sm flex items-center gap-2">
                                    <Calendar class="h-4 w-4 opacity-50" /> {{ trip.date }}
                                </td>
                                <td class="p-6 font-black text-[#3E2723] text-sm">{{ trip.passengerCount }} معتمر</td>
                                <td class="p-6">
                                    <div class="flex justify-center">
                                        <Badge :class="getStatusDetails(trip.status).color" class="h-9 px-4 rounded-xl font-black text-[10px] gap-2">
                                            <component :is="getStatusDetails(trip.status).icon" class="h-3.5 w-3.5" />
                                            {{ getStatusDetails(trip.status).label }}
                                        </Badge>
                                    </div>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </CardContent>
            <CardFooter class="p-8 bg-[#3E2723]/5 border-t border-[#E6D2B5]/20 flex justify-center">
                <Button variant="ghost" class="text-[#3E2723] font-black text-xs gap-2 hover:bg-[#E6D2B5]/20 rounded-xl px-6">
                    عرض كافة السجلات التاريخية <Calendar class="h-4 w-4" />
                </Button>
            </CardFooter>
        </Card>

        <!-- Charts (Placeholder for design consistency) -->
        <div class="space-y-6">
            <Card class="bg-gradient-to-br from-[#3E2723] to-black border-none rounded-[3rem] shadow-2xl overflow-hidden text-[#E6D2B5] h-fit">
                <CardHeader class="p-8">
                    <CardTitle class="text-xl font-black flex items-center gap-3">
                        <BarChart3 class="h-5 w-5 text-[#D4AF37]" /> التوزيع الإحصائي
                    </CardTitle>
                </CardHeader>
                <CardContent class="p-8 pt-0 space-y-8">
                    <div class="space-y-4">
                        <div class="flex justify-between text-[11px] font-black uppercase tracking-widest opacity-80">
                            <span>النمو الشهري</span>
                            <span>+15%</span>
                        </div>
                        <div class="h-2 w-full bg-white/10 rounded-full overflow-hidden">
                            <div class="h-full bg-[#D4AF37] w-[75%]" />
                        </div>
                    </div>
                    <div class="space-y-4">
                        <div class="flex justify-between text-[11px] font-black uppercase tracking-widest opacity-80">
                            <span>نسبة الإشغال</span>
                            <span>88%</span>
                        </div>
                        <div class="h-2 w-full bg-white/10 rounded-full overflow-hidden">
                            <div class="h-full bg-emerald-500 w-[88%]" />
                        </div>
                    </div>
                    <div class="p-6 bg-white/5 rounded-[2rem] border border-white/5 space-y-4">
                        <p class="text-xs font-bold leading-relaxed opacity-60 italic text-center px-4">معدل التزام الرحلات بالمواعيد المجدولة وصل إلى مستوى قياسي هذا الشهر</p>
                        <div class="flex justify-center">
                            <Badge class="bg-[#D4AF37] text-[#3E2723] font-black text-[9px] px-3">تحديث تلقائي</Badge>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Card class="bg-white/40 backdrop-blur-xl border-[#E6D2B5]/40 rounded-[3rem] shadow-2xl p-8 space-y-6">
                <div class="flex items-center gap-4">
                    <div class="h-12 w-12 rounded-2xl bg-[#E6D2B5]/20 flex items-center justify-center">
                        <PieChart class="h-6 w-6 text-[#3E2723]" />
                    </div>
                    <h3 class="text-lg font-black text-[#3E2723]">ملخص التوزيع</h3>
                </div>
                <div class="grid grid-cols-2 gap-4">
                    <div class="p-6 bg-white rounded-3xl border border-[#E6D2B5]/20 text-center space-y-2 group hover:bg-[#3E2723] transition-colors duration-500">
                        <p class="text-[9px] font-black text-[#C3A988] group-hover:text-[#D4AF37]">الطيران</p>
                        <h4 class="text-xl font-black text-[#3E2723] group-hover:text-white">92%</h4>
                    </div>
                    <div class="p-6 bg-white rounded-3xl border border-[#E6D2B5]/20 text-center space-y-2 group hover:bg-[#3E2723] transition-colors duration-500">
                        <p class="text-[9px] font-black text-[#C3A988] group-hover:text-[#D4AF37]">النقل البري</p>
                        <h4 class="text-xl font-black text-[#3E2723] group-hover:text-white">78%</h4>
                    </div>
                </div>
            </Card>
        </div>
    </div>
  </div>
</template>

<style scoped>
.animate-in {
  animation: fadeIn 0.7s ease-out;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>
