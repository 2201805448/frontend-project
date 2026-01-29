<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { statsService } from '@/services/statsService'
import { exportService } from '@/services/exportService'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { 
  FileText, 
  TrendingUp, 
  BarChart3, 
  PieChart, 
  Plane, 
  Users, 
  CheckCircle2, 
  Star,
  Activity,
  ArrowUpRight,
  Info,
  X
} from 'lucide-vue-next'

const authStore = useAuthStore()
const router = useRouter()
const stats = ref(null)
const isExportingPDF = ref(false)
const isExportingExcel = ref(false)
const isDetailsOpen = ref(false)
const isExportModalOpen = ref(false)
const activeDetails = ref(null)

onMounted(async () => {
    // Standard Permission Check
    if (!authStore.isAdmin && !authStore.isSupervisor && !authStore.isSupport) {
        router.push({ name: 'dashboard' })
        return
    }

    try {
        stats.value = await statsService.getGlobalStats()
    } catch (error) {
        console.error('Failed to load stats:', error)
    }
})

const openDetails = (type) => {
    activeDetails.value = type
    isDetailsOpen.value = true
}

const handleExport = async (format) => {
    if (!stats.value) return
    
    if (format === 'PDF') isExportingPDF.value = true
    else isExportingExcel.value = true

    // Give Vue a cycle to ensure all refs and DOM states are synced
    await new Promise(resolve => setTimeout(resolve, 500))

    try {
        const title = 'التقرير الإحصائي العام للمنصة'
        const headers = ['المؤشر', 'القيمة']
        const data = [
            ['إجمالي الرحلات', stats.value.trips.total],
            ['الرحلات المخططة', stats.value.trips.planned],
            ['الرحلات القائمة', stats.value.trips.ongoing],
            ['الرحلات المكتملة', stats.value.trips.completed],
            ['الباقات النشطة', stats.value.packages.active],
            ['إجمالي المعتمرين', stats.value.pilgrims.total],
            ['معدل الحضور', (stats.value.bookings.attendanceRate || 0) + '%'],
            ['متوسط التقييم', stats.value.evaluations.averageRating]
        ]

        console.log('REPORTS EXPORT DEBUG:', { format, dataSize: data.length, dataSample: data[0] })

        if (format === 'PDF') {
            await exportService.exportToPDF(title, headers, data, 'global_report')
        } else {
            const excelData = data.map(row => ({ 'المؤشر': row[0], 'القيمة': row[1] }))
            exportService.exportToExcel(excelData, 'global_report')
        }
    } catch (error) {
        console.error('Export failed:', error)
        alert('حدث خطأ أثناء التصدير: ' + error.message)
    } finally {
        isExportingPDF.value = false
        isExportingExcel.value = false
        isExportModalOpen.value = false
    }
}

</script>

<template>
  <div class="p-6 sm:p-10 space-y-10 animate-in fade-in slide-in-from-bottom-6 duration-1000" dir="rtl">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
      <div class="space-y-1">
        <h1 class="text-4xl font-black text-[#3E2723] tracking-tight">التقارير الإحصائية</h1>
        <p class="text-[#8D6E63] font-bold text-sm flex items-center gap-2 pr-1">
            <FileText class="h-4 w-4 text-[#D4AF37]" />
            تحليل الأداء العام للرحلات والمجموعات وباقات الخدمات
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-4">
          <Button 
            @click="isExportModalOpen = true"
            variant="outline" 
            class="rounded-2xl h-12 px-8 font-black border-[#E6D2B5] text-[#3E2723] hover:bg-[#3E2723] hover:text-white transition-all shadow-sm active:scale-95 flex items-center gap-2"
          >
            <FileText class="h-5 w-5" />
            تصدير التقرير العام
          </Button>

          <div class="bg-white/60 backdrop-blur-xl px-6 py-3 rounded-2xl border border-[#E6D2B5]/40 flex items-center gap-4 shadow-sm text-right">
              <div class="p-2 bg-green-50 rounded-lg">
                  <Activity class="h-5 w-5 text-green-600" />
              </div>
              <div>
                  <p class="text-[10px] font-black text-[#C3A988] uppercase tracking-widest leading-none mb-1">حالة النظام</p>
                  <p class="text-sm font-black text-[#3E2723]">يعمل بكفاءة عالية</p>
              </div>
          </div>
      </div>
    </div>

    <div class="space-y-10">
        <!-- QUICK STATS CARDS -->
        <div class="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card v-for="(card, index) in [
                { label: 'إجمالي الرحلات', value: stats?.trips?.total, icon: Plane, color: 'text-blue-600', bg: 'bg-blue-50' },
                { label: 'الباقات النشطة', value: stats?.packages?.active, icon: TrendingUp, color: 'text-amber-600', bg: 'bg-amber-50' },
                { label: 'إجمالي المعتمرين', value: stats?.pilgrims?.total, icon: Users, color: 'text-[#3E2723]', bg: 'bg-[#E6D2B5]/20' },
                { label: 'نسبة الحضور', value: stats?.bookings?.attendanceRate + '%', icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50' }
            ]" :key="index" class="bg-white/50 backdrop-blur-xl border-[#E6D2B5]/30 rounded-3xl shadow-lg border hover:scale-105 transition-all duration-300">
                <CardContent class="p-6">
                    <div class="flex items-center justify-between mb-4">
                        <div :class="['p-3 rounded-2xl', card.bg]">
                            <component :is="card.icon" :class="['h-6 w-6', card.color]" />
                        </div>
                        <Button variant="ghost" size="icon" @click="openDetails(card.label)" class="h-8 w-8 text-[#C3A988] hover:text-[#3E2723]">
                            <ArrowUpRight class="h-4 w-4" />
                        </Button>
                    </div>
                    <p class="text-[10px] font-black text-[#C3A988] uppercase tracking-widest mb-1">{{ card.label }}</p>
                    <h3 :class="['text-3xl font-black tracking-tighter', card.color]">{{ card.value }}</h3>
                </CardContent>
            </Card>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <!-- TRIP EXECUTION CHART -->
            <Card class="bg-white/60 backdrop-blur-2xl border-[#E6D2B5]/40 rounded-[2.5rem] shadow-xl overflow-hidden md:col-span-2">
                <CardHeader class="px-8 pt-8">
                    <CardTitle class="text-2xl font-black text-[#3E2723]">حالة تنفيذ الرحلات</CardTitle>
                    <CardDescription class="font-bold text-[#8D6E63]">موزعة حسب مراحل التنفيذ التشغيلي</CardDescription>
                </CardHeader>
                <CardContent class="p-8">
                    <div class="grid grid-cols-3 gap-6 mb-10">
                        <div v-for="st in [
                            { label: 'مخطط لها', value: stats?.trips?.planned, color: 'bg-blue-400' },
                            { label: 'قيد التنفيذ', value: stats?.trips?.ongoing, color: 'bg-amber-400' },
                            { label: 'مكتملة', value: stats?.trips?.completed, color: 'bg-green-400' }
                        ]" :key="st.label" class="space-y-4">
                            <div class="flex items-center justify-between px-2">
                                <span class="text-xs font-black text-[#8D6E63]">{{ st.label }}</span>
                                <span class="text-sm font-black text-[#3E2723]">{{ st.value }}</span>
                            </div>
                            <div class="h-24 flex items-end bg-[#E6D2B5]/10 rounded-2xl p-2">
                                <div :class="[st.color, 'w-full rounded-xl transition-all duration-1000 shadow-lg shadow-black/5']" :style="{ height: (st.value / stats?.trips?.total * 100) + '%' }"></div>
                            </div>
                        </div>
                    </div>

                    <div class="bg-[#FDFCF5] p-6 rounded-3xl border border-[#D4AF37]/10 flex items-center justify-between">
                        <div class="flex items-center gap-4">
                            <div class="h-12 w-12 bg-[#3E2723] rounded-2xl flex items-center justify-center">
                                <Activity class="h-6 w-6 text-[#D4AF37]" />
                            </div>
                            <div>
                                <p class="text-xs font-black text-[#3E2723]">معدل كفاءة التشغيل</p>
                                <p class="text-[10px] text-[#8D6E63] font-bold">بناءً على الرحلات المكتملة والحالية</p>
                            </div>
                        </div>
                        <p class="text-3xl font-black text-[#3E2723]">92%</p>
                    </div>
                </CardContent>
            </Card>

            <!-- PILGRIM DISTRIBUTION (PIE CHART MOCKUP) -->
            <Card class="bg-[#3E2723] border-none rounded-[2.5rem] shadow-2xl relative overflow-hidden group">
                <CardHeader class="px-8 pt-8 relative z-10">
                    <CardTitle class="text-white font-black text-2xl">توزيع المعتمرين</CardTitle>
                    <CardDescription class="font-bold text-[#E6D2B5]/60">حسب الجنسية والانتماء</CardDescription>
                </CardHeader>
                <CardContent class="px-8 pb-8 relative z-10">
                    <div class="flex justify-center my-8">
                        <!-- Custom CSS Pie Chart Mockup -->
                        <div class="h-48 w-48 rounded-full border-[16px] border-[#D4AF37] border-l-[#E6D2B5] border-b-[#C3A988] flex items-center justify-center relative">
                            <div class="text-center">
                                <p class="text-4xl font-black text-white">{{ stats?.pilgrims?.total }}</p>
                                <p class="text-[8px] text-[#E6D2B5]/40 font-black uppercase tracking-widest mt-1">إجمالي العدد</p>
                            </div>
                        </div>
                    </div>
                    <div class="space-y-3">
                        <div v-for="d in stats?.pilgrims?.distribution" :key="d.label" class="flex items-center justify-between">
                            <div class="flex items-center gap-2">
                                <div class="h-2 w-2 rounded-full bg-[#D4AF37]"></div>
                                <span class="text-[10px] font-black text-[#E6D2B5]">{{ d.label }}</span>
                            </div>
                            <span class="text-[10px] font-black text-[#E6D2B5]/60">{{ d.value }} شخص</span>
                        </div>
                    </div>
                </CardContent>
                <div class="absolute -right-20 -bottom-20 opacity-5 group-hover:scale-110 transition-transform duration-1000">
                    <PieChart class="h-64 w-64 text-white" />
                </div>
            </Card>
        </div>

        <!-- EVALUATIONS & FEEDBACK -->
        <Card class="bg-white/60 backdrop-blur-2xl border-[#E6D2B5]/40 rounded-[3rem] shadow-xl overflow-hidden">
            <div class="grid grid-cols-1 md:grid-cols-3 divide-x divide-x-reverse divide-[#E6D2B5]/20">
                <div class="p-10 space-y-6">
                    <h4 class="text-xl font-black text-[#3E2723]">التقييم العام للمنصة</h4>
                    <div class="flex items-center gap-4">
                        <p class="text-6xl font-black text-[#D4AF37]">{{ stats?.evaluations?.averageRating }}</p>
                        <div class="space-y-1">
                            <div class="flex gap-1">
                                <Star v-for="i in 5" :key="i" :class="['h-4 w-4 fill-[#D4AF37]', i > 4 ? 'opacity-30' : '']" />
                            </div>
                            <p class="text-[10px] font-black text-[#8D6E63] uppercase tracking-widest">بناءً على 480 تقييم</p>
                        </div>
                    </div>
                    <div class="bg-[#FDFCF5] p-4 rounded-2xl border border-[#E6D2B5]/40">
                        <p class="text-xs font-black text-[#3E2723] mb-2">معدل الرضا</p>
                        <div class="h-2 w-full bg-[#E6D2B5]/20 rounded-full overflow-hidden">
                            <div class="h-full bg-[#3E2723] w-[96%] rounded-full"></div>
                        </div>
                        <p class="text-right text-[10px] font-black text-[#D4AF37] mt-2">{{ stats?.evaluations?.satisfactionRate }}%</p>
                    </div>
                </div>
                
                <div class="md:col-span-2 p-10 bg-white/30">
                    <h4 class="text-xl font-black text-[#3E2723] mb-6 flex items-center gap-3">
                        <TrendingUp class="h-6 w-6 text-[#D4AF37]" />
                        أحدث آراء المتمريد
                    </h4>
                    <div class="space-y-6">
                        <div v-for="f in stats?.evaluations?.recentFeedback" :key="f.id" class="p-5 bg-white rounded-3xl border border-[#E6D2B5]/20 shadow-sm relative group hover:shadow-md transition-all">
                            <div class="flex justify-between items-start mb-2">
                                <p class="text-sm font-black text-[#3E2723]">{{ f.user }}</p>
                                <div class="flex gap-0.5">
                                    <Star v-for="i in f.rating" :key="i" class="h-3 w-3 fill-[#D4AF37] text-[#D4AF37]" />
                                </div>
                            </div>
                            <p class="text-xs font-bold text-[#8D6E63] leading-relaxed italic">"{{ f.comment }}"</p>
                            <div class="absolute -left-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-all">
                                <Button variant="ghost" size="icon" class="h-8 w-8 bg-[#3E2723] text-white rounded-full">
                                    <ArrowUpRight class="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </Card>
    </div>

    <!-- DATA DETAILS MODAL (SMALL & CENTERED) -->
    <Dialog v-model:open="isDetailsOpen">
      <DialogContent class="max-w-sm bg-white border-[#E6D2B5] rounded-[2.5rem] shadow-2xl p-0 overflow-hidden text-right">
        <DialogHeader class="px-8 py-6 border-b border-[#E6D2B5]/20 bg-[#3E2723] text-center flex-shrink-0 relative">
            <div class="flex justify-center mb-4">
                <div class="h-12 w-12 bg-[#D4AF37] rounded-2xl flex items-center justify-center shadow-lg">
                    <Info class="h-6 w-6 text-white" />
                </div>
            </div>
            <DialogTitle class="text-2xl font-black text-white text-center">تفاصيل البيانات</DialogTitle>
            <DialogDescription class="text-[#E6D2B5] font-bold text-xs text-center mt-1">
                {{ activeDetails }} - التقرير المفصل للفترة الحالية
            </DialogDescription>
            <Button @click="isDetailsOpen = false" variant="ghost" class="absolute top-4 left-4 h-8 w-8 p-0 text-white/50 hover:text-white hover:bg-white/10 rounded-full">
                <X class="h-5 w-5" />
            </Button>
        </DialogHeader>

        <div class="p-8 space-y-6">
            <div class="p-6 bg-[#FDFCF5] rounded-3xl border border-[#D4AF37]/10 text-center">
                <p class="text-[10px] font-black text-[#C3A988] uppercase tracking-widest mb-2">القيمة الحالية</p>
                <h4 class="text-4xl font-black text-[#3E2723]">{{ stats?.trips?.total }}</h4>
            </div>
            <p class="text-xs font-bold text-[#8D6E63] text-center leading-relaxed">
                يتم تحديث هذه البيانات تلقائياً بناءً على العمليات اليومية وحجوزات المعتمرين المؤكدة في النظام.
            </p>
        </div>

        <div class="p-6 bg-white/20 flex justify-center border-t border-[#E6D2B5]/10">
            <Button @click="isDetailsOpen = false" class="rounded-2xl h-12 px-12 font-black bg-[#3E2723] text-white hover:bg-black shadow-lg transition-all active:scale-95">
                فهمت ذلك
            </Button>
        </div>
      </DialogContent>
    </Dialog>

    <!-- EXPORT FORMAT MODAL (SMALL & CENTERED) -->
    <Dialog v-model:open="isExportModalOpen">
      <DialogContent class="max-w-xs bg-white border-[#E6D2B5] rounded-[2.5rem] shadow-2xl p-8 overflow-hidden text-center">
        <DialogHeader class="mb-6">
            <div class="mx-auto h-16 w-16 bg-[#3E2723] rounded-3xl flex items-center justify-center shadow-xl mb-4 rotate-3 group-hover:rotate-6 transition-transform">
                <FileText class="h-8 w-8 text-[#D4AF37]" />
            </div>
            <DialogTitle class="text-2xl font-black text-[#3E2723]">تصدير التقرير</DialogTitle>
            <DialogDescription class="text-[#8D6E63] font-bold text-xs mt-2">
                اختر الصيغة المناسبة للتحميل
            </DialogDescription>
        </DialogHeader>

        <div class="grid grid-cols-1 gap-4">
            <Button 
                @click="handleExport('PDF')"
                class="h-14 rounded-2xl bg-[#3E2723] text-white hover:bg-black font-black text-[15px] shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2"
            >
                <FileText class="h-5 w-5 text-[#D4AF37]" />
                تحميل PDF (رسمي)
            </Button>
            <Button 
                @click="handleExport('Excel')"
                variant="outline"
                class="h-14 rounded-2xl border-2 border-[#E6D2B5] text-[#3E2723] hover:bg-[#E6D2B5]/20 font-black text-[15px] transition-all active:scale-95 flex items-center justify-center gap-2"
            >
                <TrendingUp class="h-5 w-5 text-[#D4AF37]" />
                تحميل Excel
            </Button>
        </div>

        <button @click="isExportModalOpen = false" class="mt-6 text-[#C3A988] hover:text-[#3E2723] text-xs font-black transition-colors">
            تراجع
        </button>
      </DialogContent>
    </Dialog>

    <!-- PROCESSING MODAL -->
    <Dialog :open="isExportingPDF || isExportingExcel">
      <DialogContent class="max-w-[280px] bg-[#3E2723] border-[#D4AF37]/30 rounded-[2rem] shadow-2xl p-8 overflow-hidden text-center outline-none">
        <div class="flex flex-col items-center gap-6 py-4">
            <div class="relative">
                <FileText class="h-10 w-10 text-[#D4AF37]" />
            </div>
            <div class="space-y-2">
                <h3 class="text-xl font-black text-white">جاري المعالجة...</h3>
                <p class="text-[#E6D2B5] text-[10px] font-bold uppercase tracking-widest leading-relaxed">
                    يتم الآن تحضير التقرير <br/> يرجى الانتظار لحفظ الملف
                </p>
            </div>
        </div>
      </DialogContent>
    </Dialog>
  </div>
</template>
