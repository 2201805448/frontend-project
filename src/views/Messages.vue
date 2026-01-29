<script setup>
import { ref, onMounted, computed, nextTick, watch } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { messagingService } from '@/services/messagingService'
import { 
  MessageSquare, 
  Send, 
  Search, 
  User, 
  ChevronLeft,
  MoreVertical,
  Plus,
  AlertCircle
} from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog'
import { getImageUrl } from '@/lib/utils'

const authStore = useAuthStore()
const recentChats = ref([])
const recipients = ref([])
const activeChat = ref(null)
const conversation = ref([])
const newMessage = ref('')
const searchQuery = ref('')
const isNewChatModalOpen = ref(false)
const chatScrollArea = ref(null)

const currentUser = computed(() => ({
  id: authStore.user?.id || 999,
  name: authStore.user?.full_name || 'Guest User',
  role: authStore.user?.role || 'USER',
  tripId: authStore.user?.tripId || 1,
  supervisorId: authStore.user?.supervisorId || 101
}))

const filteredRecipients = computed(() => {
  if (!searchQuery.value) return recipients.value
  return recipients.value.filter(r => 
    r.name.toLowerCase().includes(searchQuery.value.toLowerCase())
  )
})

const loadRecentChats = async () => {
  recentChats.value = await messagingService.getRecentChats(currentUser.value.id)
}

const loadRecipients = async () => {
  recipients.value = await messagingService.getRecipients(currentUser.value)
}

const selectChat = async (chat) => {
  activeChat.value = chat
  conversation.value = await messagingService.getConversation(currentUser.value.id, chat.userId)
  scrollToBottom()
}

const startNewChat = (recipient) => {
  isNewChatModalOpen.value = false
  selectChat({ userId: recipient.id, userName: recipient.name })
}

const handleSendMessage = async () => {
  if (!newMessage.value.trim() || !activeChat.value) return

  try {
    await messagingService.sendMessage(currentUser.value, activeChat.value.userId, newMessage.value)
    newMessage.value = ''
    conversation.value = await messagingService.getConversation(currentUser.value.id, activeChat.value.userId)
    await loadRecentChats()
    scrollToBottom()
  } catch (error) {
    console.error('Failed to send message:', error)
  }
}

const scrollToBottom = () => {
  nextTick(() => {
    if (chatScrollArea.value) {
      const scrollElement = chatScrollArea.value.$el.querySelector('[data-radix-scroll-area-viewport]')
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight
      }
    }
  })
}

onMounted(async () => {
  await loadRecentChats()
  await loadRecipients()
})

watch(conversation, () => {
  scrollToBottom()
}, { deep: true })

</script>

<template>
  <div class="flex h-[calc(100vh-120px)] bg-[#FDFCF5]/50 rounded-[3rem] overflow-hidden border border-[#E6D2B5]/30 shadow-2xl animate-in fade-in duration-700">
    <!-- Chat Sidebar -->
    <div class="w-80 border-l border-[#E6D2B5]/30 bg-white/40 backdrop-blur-md flex flex-col">
      <div class="p-6 border-b border-[#E6D2B5]/20">
        <div class="flex items-center justify-between mb-6">
          <h2 class="text-2xl font-black text-[#3E2723]">المحادثات</h2>
          <Button 
            @click="isNewChatModalOpen = true" 
            variant="ghost" 
            size="icon" 
            class="rounded-xl hover:bg-[#E6D2B5]/30 text-[#3E2723]"
          >
            <Plus class="h-6 w-6" />
          </Button>
        </div>
        <div class="relative">
          <Search class="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8D6E63]" />
          <Input 
            v-model="searchQuery" 
            placeholder="بحث عن محادثة..." 
            class="pr-10 bg-white/60 border-[#E6D2B5]/40 rounded-xl h-10 text-sm font-bold"
          />
        </div>
      </div>

      <ScrollArea class="flex-1">
        <div class="p-2 space-y-1">
          <button 
            v-for="chat in recentChats" 
            :key="chat.userId"
            @click="selectChat(chat)"
            :class="[
              'w-full flex items-center gap-4 p-4 rounded-3xl transition-all text-right',
              activeChat?.userId === chat.userId ? 'bg-[#3E2723] text-[#E6D2B5] shadow-lg scale-[0.98]' : 'hover:bg-[#E6D2B5]/20 text-[#3E2723]'
            ]"
          >
            <Avatar class="h-12 w-12 border-2" :class="activeChat?.userId === chat.userId ? 'border-[#E6D2B5]/30' : 'border-[#E6D2B5]/10'">
              <AvatarImage v-if="chat.avatar" :src="getImageUrl(chat.avatar)" />
              <AvatarFallback class="bg-[#D4AF37] text-white font-black">
                {{ chat.userName.charAt(0) }}
              </AvatarFallback>
            </Avatar>
            <div class="flex-1 min-w-0">
              <div class="flex justify-between items-baseline mb-1">
                <span class="font-black text-sm truncate">{{ chat.userName }}</span>
                <span :class="['text-[10px] font-bold', activeChat?.userId === chat.userId ? 'text-[#E6D2B5]/60' : 'text-[#8D6E63]']">
                  {{ new Date(chat.timestamp).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' }) }}
                </span>
              </div>
              <p :class="['text-xs font-bold truncate', activeChat?.userId === chat.userId ? 'text-[#E6D2B5]/70' : 'text-[#8D6E63]']">
                {{ chat.lastMessage }}
              </p>
            </div>
            <div v-if="chat.unread" class="w-2 h-2 rounded-full bg-[#D4AF37] shadow-[0_0_10px_#D4AF37]"></div>
          </button>

          <div v-if="recentChats.length === 0" class="py-20 text-center px-6">
            <div class="bg-[#E6D2B5]/20 h-16 w-16 rounded-3xl flex items-center justify-center mx-auto mb-4">
              <MessageSquare class="h-8 w-8 text-[#C3A988]" />
            </div>
            <p class="text-[#8D6E63] font-black text-sm">لا توجد محادثات نشطة</p>
            <p class="text-[#C3A988] font-bold text-[10px] mt-1">ابدأ محادثة جديدة الآن مع المشرفين أو الدعم</p>
          </div>
        </div>
      </ScrollArea>
    </div>

    <!-- Chat Area -->
    <div class="flex-1 flex flex-col bg-white/20">
      <template v-if="activeChat">
        <!-- Chat Header -->
        <div class="p-6 border-b border-[#E6D2B5]/20 flex items-center justify-between bg-white/40 backdrop-blur-md">
          <div class="flex items-center gap-4">
            <Avatar class="h-12 w-12 border-2 border-[#D4AF37]/20">
              <AvatarImage v-if="activeChat.avatar" :src="getImageUrl(activeChat.avatar)" />
              <AvatarFallback class="bg-[#D4AF37] text-white font-black text-lg">
                {{ activeChat.userName.charAt(0) }}
              </AvatarFallback>
            </Avatar>
            <div>
              <h3 class="text-xl font-black text-[#3E2723]">{{ activeChat.userName }}</h3>
              <p class="text-[#8D6E63] font-bold text-[10px]">متصل الآن</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" class="rounded-xl text-[#8D6E63]">
            <MoreVertical class="h-5 w-5" />
          </Button>
        </div>

        <!-- Messages Area -->
        <ScrollArea ref="chatScrollArea" class="flex-1 p-8">
          <div class="space-y-6">
            <div 
              v-for="msg in conversation" 
              :key="msg.id"
              :class="['flex', msg.senderId === currentUser.id ? 'justify-start' : 'justify-end']"
            >
              <div 
                :class="[
                  'max-w-[70%] p-4 rounded-[2rem] shadow-sm animate-in slide-in-from-bottom-2',
                  msg.senderId === currentUser.id 
                    ? 'bg-[#3E2723] text-[#E6D2B5] rounded-tr-none' 
                    : 'bg-white text-[#3E2723] rounded-tl-none border border-[#E6D2B5]/20'
                ]"
              >
                <p class="text-sm font-bold leading-relaxed">{{ msg.content }}</p>
                <div 
                  :class="[
                    'text-[9px] mt-2 font-bold',
                    msg.senderId === currentUser.id ? 'text-[#E6D2B5]/50' : 'text-[#8D6E63]/60'
                  ]"
                >
                  {{ new Date(msg.timestamp).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' }) }}
                </div>
              </div>
            </div>
          </div>
        </ScrollArea>

        <!-- Message Input -->
        <div class="p-8 bg-white/40 backdrop-blur-md border-t border-[#E6D2B5]/20">
          <div class="relative flex items-center gap-4">
            <Input 
              v-model="newMessage" 
              @keyup.enter="handleSendMessage"
              placeholder="اكتب رسالتك هنا..." 
              class="flex-1 h-14 bg-white rounded-2xl border-[#E6D2B5]/40 px-6 font-bold shadow-inner"
            />
            <Button 
              @click="handleSendMessage"
              :disabled="!newMessage.trim()"
              class="h-14 w-14 rounded-2xl bg-[#D4AF37] hover:bg-[#B59124] text-white shadow-lg transition-all active:scale-90 flex items-center justify-center shrink-0"
            >
              <Send class="h-6 w-6 -rotate-45 -mr-1" />
            </Button>
          </div>
        </div>
      </template>

      <!-- Empty State -->
      <div v-else class="flex-1 flex flex-col items-center justify-center p-12 text-center opacity-60">
        <div class="bg-white p-10 rounded-[3rem] shadow-xl border border-[#E6D2B5]/30 mb-8 animate-bounce transition-all duration-1000">
          <MessageSquare class="h-20 w-20 text-[#D4AF37]" />
        </div>
        <h3 class="text-3xl font-black text-[#3E2723] mb-4">مرحباً بك في نظام المراسلة الداخلي</h3>
        <p class="text-[#8D6E63] font-black max-w-sm mx-auto leading-relaxed">
          اختر محادثة من القائمة الجانبية أو ابدأ محادثة جديدة للتواصل مع فريق العمل والمشرفين.
        </p>
      </div>
    </div>

    <!-- New Chat Modal (Small & Centered) -->
    <Dialog v-model:open="isNewChatModalOpen">
      <DialogContent class="max-w-sm bg-[#FDFCF5] border-[#E6D2B5]/40 rounded-[2.5rem] shadow-2xl p-0 overflow-hidden text-right">
        <DialogHeader class="px-8 py-6 border-b border-[#E6D2B5]/20 bg-white/40 backdrop-blur-lg text-center">
            <div class="flex justify-center mb-2">
                <User class="h-6 w-6 text-[#D4AF37]" />
            </div>
            <DialogTitle class="text-xl font-black text-[#3E2723] text-center">
                بدء محادثة جديدة
            </DialogTitle>
            <DialogDescription class="font-bold text-[#8D6E63] mt-2 text-center">
                اختر المستلم المصرح له للتواصل
            </DialogDescription>
        </DialogHeader>

        <div class="p-6">
          <div class="relative mb-4">
            <Search class="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8D6E63]" />
            <Input v-model="searchQuery" placeholder="بحث عن مستخدم..." class="pr-10 bg-white/60 border-[#E6D2B5]/40 rounded-xl" />
          </div>

          <ScrollArea class="h-60">
            <div class="space-y-1">
              <button 
                v-for="recipient in filteredRecipients" 
                :key="recipient.id"
                @click="startNewChat(recipient)"
                class="w-full flex items-center gap-3 p-3 rounded-2xl hover:bg-[#E6D2B5]/20 text-right transition-colors"
              >
                <Avatar class="h-8 w-8 border border-[#E6D2B5]/20">
                  <AvatarImage v-if="recipient.avatar" :src="getImageUrl(recipient.avatar)" />
                  <AvatarFallback class="bg-[#3E2723] text-[#E6D2B5] text-[10px] font-black">
                    {{ recipient.name.charAt(0) }}
                  </AvatarFallback>
                </Avatar>
                <div class="flex-1 min-w-0">
                  <p class="text-sm font-black text-[#3E2723] truncate">{{ recipient.name }}</p>
                  <p class="text-[9px] font-bold text-[#8D6E63]">
                    {{ recipient.role === 'SUPERVISOR' ? 'مشرف المجموعة' : recipient.role === 'ADMIN' ? 'المدير' : 'دعم فني' }}
                  </p>
                </div>
              </button>
            </div>
          </ScrollArea>
        </div>

        <DialogFooter class="p-4 bg-white/20 border-t border-[#E6D2B5]/10">
          <Button 
            variant="outline" 
            @click="isNewChatModalOpen = false" 
            class="w-full rounded-xl font-black border-[#E6D2B5]/60"
          >
            إغاء
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>

<style scoped>
.animate-in {
  animation: fade-in 0.5s ease-out;
}
@keyframes fade-in {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>
