import { useState, useEffect, useMemo } from 'react';
import { supabase } from './supabase';
import type { FormEvent } from 'react';
import {
  Scissors,
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  Phone,
  MessageSquare,
  CheckCircle2,
  X,
  ChevronRight,
  Sparkles,
  Lock,
  LogOut,
  Plus,
  Trash2,
  Edit,
  ShieldCheck,
  Star,
  User,
  Settings,
  AlertCircle,
  ExternalLink,
  Check,
} from 'lucide-react';

type Service = {
  id: string;
  name: string;
  category: string;
  duration: number;
  price: number;
  description: string;
  image: string;
  popular: boolean;
};

type ServiceDraft = Omit<Service, 'id'> & { id?: string };

type Appointment = {
  id: string;
  clientName: string;
  clientPhone: string;
  serviceId: string;
  serviceName: string;
  date: string;
  startTime: string;
  endTime: string;
  duration: number;
  price: number;
  notes: string;
  status: 'confirmado' | 'cancelado';
  createdAt: string;
};

type ToastMessage = { msg: string; type: 'success' | 'error' };

type SalonConfig = {
  salonName: string;
  tagline: string;
  whatsapp: string;
  displayPhone: string;
  address: string;
  cityState: string;
  zipCode: string;
  reference: string;
  openingTime: string;
  closingTime: string;
  openDays: number[];
  adminPassword: string;
  apiWebhookUrl: string;
};

type ClientSummary = {
  name: string;
  phone: string;
  totalAppointments: number;
  lastService: string;
  lastDate: string;
};

// --- SEED INITIAL DATA FOR LOCAL STORAGE PERSISTENCE ---
const INITIAL_SERVICES: Service[] = [
  {
    id: 's1',
    name: 'Knotless Box Braids (Médias)',
    category: 'Box Braids',
    duration: 240, // 4 hours
    price: 240,
    description: 'Tranças sem nó na raiz, promovendo leveza, menor tração no couro cabeludo e caimento super natural.',
    image: 'https://images.pexels.com/photos/13767165/pexels-photo-13767165.jpeg?auto=compress&cs=tinysrgb&w=800',
    popular: true
  },
  {
    id: 's2',
    name: 'Gypsy Braids Luxo Orgânico',
    category: 'Gypsy Braids',
    duration: 300, // 5 hours
    price: 310,
    description: 'Combinação charmosa de tranças com mechas cacheadas leves soltas ao longo do comprimento.',
    image: 'https://images.pexels.com/photos/27936908/pexels-photo-27936908.jpeg?auto=compress&cs=tinysrgb&w=800',
    popular: true
  },
  {
    id: 's3',
    name: 'Boho Braids Premium',
    category: 'Boho Braids',
    duration: 270, // 4.5 hours
    price: 330,
    description: 'Estilo despojado e elegante com pontas onduladas e mechas cacheadas humanas/orgânicas de alta maciez.',
    image: 'https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?auto=format&fit=crop&w=800&q=80',
    popular: true
  },
  {
    id: 's4',
    name: 'Fulani Braids com Búzios & Acessórios',
    category: 'Fulani Braids',
    duration: 210, // 3.5 hours
    price: 250,
    description: 'Padrão tradicional fulani com trança central, laterais direcionadas e acabamento com búzios ou anéis dourados.',
    image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=800&q=80',
    popular: false
  },
  {
    id: 's5',
    name: 'Nagô Desenhada Rasteira',
    category: 'Nagô',
    duration: 120, // 2 hours
    price: 130,
    description: 'Trança rasteira desenhada no couro cabeludo com geometrias personalizadas e alta precisão.',
    image: 'https://images.unsplash.com/photo-1560869713-7d0a29430803?auto=format&fit=crop&w=800&q=80',
    popular: false
  },
  {
    id: 's6',
    name: 'Tranças Nagô com Jumbo Longo',
    category: 'Tranças com jumbo',
    duration: 180, // 3 hours
    price: 190,
    description: 'Alimentadas com jumbo premium até a cintura, combinando durabilidade, brilho e leveza.',
    image: 'https://images.unsplash.com/photo-1519699047748-de8e457a634e?auto=format&fit=crop&w=800&q=80',
    popular: true
  },
  {
    id: 's7',
    name: 'Penteado Afro para Noivas & Eventos',
    category: 'Penteados personalizados',
    duration: 150, // 2.5 hours
    price: 220,
    description: 'Coque estruturado com tranças sofisticadas, tiaras de nagô e finalização especial para ocasiões inesquecíveis.',
    image: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=800&q=80',
    popular: false
  }
];

const INITIAL_CONFIG: SalonConfig = {
  salonName: 'AFRO ENCANTO',
  tagline: 'Sua beleza. Sua identidade.',
  whatsapp: '5521987654321', // Formatted for wa.me link
  displayPhone: '(21) 98765-4321',
  address: 'Estrada do Portela, 99 - Madureira',
  cityState: 'Rio de Janeiro / RJ',
  zipCode: '21351-050',
  reference: 'Próximo ao Madureira Shopping e Estação de Trem',
  openingTime: '08:00',
  closingTime: '19:00',
  openDays: [1, 2, 3, 4, 5, 6], // Mon-Sat
  adminPassword: 'afro2026',
  apiWebhookUrl: 'https://api.z-api.io/instances/YOUR_INSTANCE/token/YOUR_TOKEN/send-text'
};

const CATEGORIES = [
  'Todas',
  'Box Braids',
  'Gypsy Braids',
  'Boho Braids',
  'Fulani Braids',
  'Nagô',
  'Tranças com jumbo',
  'Penteados personalizados'
];

// Seed sample appointments for today & tomorrow
const getTomorrowDateStr = (daysAhead = 1) => {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().split('T')[0];
};

const INITIAL_APPOINTMENTS: Appointment[] = [
  {
    id: 'apt-101',
    clientName: 'Dandara da Silva',
    clientPhone: '(21) 99123-4567',
    serviceId: 's1',
    serviceName: 'Knotless Box Braids (Médias)',
    date: getTomorrowDateStr(1),
    startTime: '09:00',
    endTime: '13:00',
    duration: 240,
    price: 240,
    notes: 'Jumbo cor 2 (castanho escuro), comprimento na cintura.',
    status: 'confirmado',
    createdAt: new Date().toISOString()
  },
  {
    id: 'apt-102',
    clientName: 'Taís Araújo',
    clientPhone: '(21) 98888-7777',
    serviceId: 's3',
    serviceName: 'Boho Braids Premium',
    date: getTomorrowDateStr(2),
    startTime: '10:00',
    endTime: '14:30',
    duration: 270,
    price: 330,
    notes: 'Quer mechas no tom mel/dourado #27.',
    status: 'confirmado',
    createdAt: new Date().toISOString()
  }
];

export default function App() {
  // --- PERSISTENT STATE ---
  const [services, setServices] = useState<Service[]>(() => {
    const saved = localStorage.getItem('afro_services');
      if (!saved) return INITIAL_SERVICES;

  const parsed: Service[] = JSON.parse(saved);

  return parsed.map((service: Service) => {
    if (service.id === 's1') {
      return {
        ...service,
        image: 'https://images.pexels.com/photos/13767165/pexels-photo-13767165.jpeg?auto=compress&cs=tinysrgb&w=800'
      };
    }

    if (service.id === 's2') {
      return {
        ...service,
        image: 'https://images.pexels.com/photos/27936908/pexels-photo-27936908.jpeg?auto=compress&cs=tinysrgb&w=800'
      };
    }

    return service;
  });
});
useEffect(() => {
  async function carregarServicos() {
    const { data, error } = await supabase
      .from('services')
      .select('*')
      .eq('active', true);

    if (error) {
      console.error('Erro ao carregar serviços:', error.message);
      return;
    }

    if (data) {
      setServices(data as Service[]);
      console.log('Serviços carregados do Supabase:', data);
    }
  }

  carregarServicos();
}, []);

  const [appointments, setAppointments] = useState<Appointment[]>(() => {
    const saved = localStorage.getItem('afro_appointments');
    return saved ? JSON.parse(saved) : INITIAL_APPOINTMENTS;
  });

  const [blockedDates, setBlockedDates] = useState<string[]>(() => {
    const saved = localStorage.getItem('afro_blocked_dates');
    return saved ? JSON.parse(saved) : [];
  });

  const [config, setConfig] = useState<SalonConfig>(() => {
    const saved = localStorage.getItem('afro_config');
    return saved ? JSON.parse(saved) : INITIAL_CONFIG;
  });

  // --- UI NAVIGATION & MODAL STATE ---
  const [activeTab, setActiveTab] = useState('portfolio'); // 'portfolio', 'booking', 'about', 'contact'
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [adminTab, setAdminTab] = useState('agenda'); // 'agenda', 'catalog', 'availability', 'clients', 'settings'
  const [toastMessage, setToastMessage] = useState<ToastMessage | null>(null);

  // --- BOOKING FLOW STATE ---
  const [bookingStep, setBookingStep] = useState(1);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [bookingDate, setBookingDate] = useState('');
  const [bookingTime, setBookingTime] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientNotes, setClientNotes] = useState('');
  const [completedBooking, setCompletedBooking] = useState<Appointment | null>(null);

  // --- ADMIN EDIT STATES ---
  const [editingService, setEditingService] = useState<ServiceDraft | null>(null);
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [newBlockedDate, setNewBlockedDate] = useState('');

  // Persist storage on change
  useEffect(() => {
    localStorage.setItem('afro_services', JSON.stringify(services));
  }, [services]);

  useEffect(() => {
    localStorage.setItem('afro_appointments', JSON.stringify(appointments));
  }, [appointments]);

  useEffect(() => {
    localStorage.setItem('afro_blocked_dates', JSON.stringify(blockedDates));
  }, [blockedDates]);

  useEffect(() => {
    localStorage.setItem('afro_config', JSON.stringify(config));
  }, [config]);

  // Toast notification helper
  const showNotification = (msg: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ msg, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Helper to format minutes into human readable text (e.g. 240 -> "4h", 270 -> "4h 30m")
  const formatDuration = (mins: number | null | undefined) => {
    if (!mins) return 'Duração N/I';
    const hours = Math.floor(mins / 60);
    const minutes = mins % 60;
    if (minutes === 0) return `${hours}h`;
    return `${hours}h ${minutes}min`;
  };

  // Convert "HH:MM" to minutes from midnight
  const timeToMins = (t: string) => {
    if (!t) return 0;
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  };

  // Convert minutes from midnight to "HH:MM"
  const minsToTime = (m: number) => {
    const hours = Math.floor(m / 60).toString().padStart(2, '0');
    const mins = (m % 60).toString().padStart(2, '0');
    return `${hours}:${mins}`;
  };

  // Calculate available time slots for a given date and service duration
  const availableTimeSlots = useMemo(() => {
    if (!bookingDate || !selectedService) return [];

    // Check if date is blocked manually
    if (blockedDates.includes(bookingDate)) return [];

    // Check if day of week is open
    const [year, month, day] = bookingDate.split('-').map(Number);
    const dateObj = new Date(year, month - 1, day);
    const dayOfWeek = dateObj.getDay(); // 0 = Sun, 1 = Mon ...
    if (!config.openDays.includes(dayOfWeek)) return [];

    const startDayMins = timeToMins(config.openingTime);
    const endDayMins = timeToMins(config.closingTime);
    const serviceDuration = selectedService.duration || 120;

    // Filter active appointments for the chosen date
    const dayAppointments = appointments.filter(
      (apt) => apt.date === bookingDate && apt.status !== 'cancelado'
    );

    const slots = [];
    const stepMins = 30; // Slots generated every 30 mins

    for (let current = startDayMins; current + serviceDuration <= endDayMins; current += stepMins) {
      const slotStart = current;
      const slotEnd = current + serviceDuration;

      // Check collision with existing appointments
      let hasConflict = false;
      for (const apt of dayAppointments) {
        const aptStart = timeToMins(apt.startTime);
        const aptEnd = timeToMins(apt.endTime);

        // Overlap condition: slot overlaps if slotStart < aptEnd AND slotEnd > aptStart
        if (slotStart < aptEnd && slotEnd > aptStart) {
          hasConflict = true;
          break;
        }
      }

      if (!hasConflict) {
        slots.push(minsToTime(slotStart));
      }
    }

    return slots;
  }, [bookingDate, selectedService, appointments, blockedDates, config]);

  // Start booking for a specific service
  const handleSelectServiceForBooking = (service: Service) => {
    setSelectedService(service);
    setBookingStep(2);
    setActiveTab('booking');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Submit appointment booking
  const handleConfirmBooking = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!clientName || !clientPhone || !bookingDate || !bookingTime || !selectedService) {
      showNotification('Por favor, preencha todos os campos obrigatórios.', 'error');
      return;
    }

    const startMins = timeToMins(bookingTime);
    const endMins = startMins + selectedService.duration;
    const endTime = minsToTime(endMins);

    const newAppointment: Appointment = {
      id: `apt-${Date.now()}`,
      clientName,
      clientPhone,
      serviceId: selectedService.id,
      serviceName: selectedService.name,
      date: bookingDate,
      startTime: bookingTime,
      endTime,
      duration: selectedService.duration,
      price: selectedService.price,
      notes: clientNotes,
      status: 'confirmado',
      createdAt: new Date().toISOString()
    };

    setAppointments((prev) => [newAppointment, ...prev]);
    setCompletedBooking(newAppointment);
    setBookingStep(5); // Success step
    showNotification('Agendamento realizado com sucesso!');
  };

  // Generate WhatsApp message link
  const getWhatsAppMessageUrl = (apt: Appointment) => {
    const formattedDate = apt.date.split('-').reverse().join('/');
    const text = `Olá, AFRO ENCANTO! Gostaria de confirmar meu agendamento:

✨ *Cliente:* ${apt.clientName}
💇‍♀️ *Serviço:* ${apt.serviceName}
📅 *Data:* ${formattedDate} às ${apt.startTime} (Previsão término: ${apt.endTime})
💰 *Valor:* R$ ${apt.price ? apt.price.toFixed(2) : 'Sob Consulta'}
📍 *Local:* ${config.address} - ${config.cityState}
📝 *Observações:* ${apt.notes || 'Nenhuma'}

Aguardando a confirmação! ✨`;

    return `https://wa.me/${config.whatsapp}?text=${encodeURIComponent(text)}`;
  };

  // Admin login check
  const handleAdminLogin = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (adminPasswordInput === config.adminPassword) {
      setIsAdminLoggedIn(true);
      setShowAdminModal(false);
      setAdminPasswordInput('');
      showNotification('Bem-vinda ao Painel Administrativo!');
    } else {
      showNotification('Senha incorreta! Verifique a senha padrão.', 'error');
    }
  };

  // Admin Service Save
  const handleSaveService = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingService) return;

    const serviceToSave = editingService;
    if (!serviceToSave.name || !serviceToSave.category) {
      showNotification('Preencha os campos obrigatórios do serviço.', 'error');
      return;
    }

    if (serviceToSave.id) {
      const updatedService: Service = { ...serviceToSave, id: serviceToSave.id };
      setServices((prev) =>
        prev.map((service) => (service.id === updatedService.id ? updatedService : service))
      );
      showNotification('Serviço atualizado!');
    } else {
      const newSvc: Service = {
        ...serviceToSave,
        id: `s-${Date.now()}`,
        price: Number(serviceToSave.price) || 0,
        duration: Number(serviceToSave.duration) || 180,
        image: serviceToSave.image || 'https://images.pexels.com/photos/13767165/pexels-photo-13767165.jpeg?auto=compress&cs=tinysrgb&w=800'
      };
      setServices((prev) => [...prev, newSvc]);
      showNotification('Novo modelo cadastrado!');
    }
    setShowServiceModal(false);
    setEditingService(null);
  };

  const handleDeleteService = (id: string) => {
    setServices((prev) => prev.filter((s) => s.id !== id));
    showNotification('Modelo excluído do catálogo.');
  };

  const handleToggleBlockDate = (dateStr: string) => {
    if (blockedDates.includes(dateStr)) {
      setBlockedDates((prev) => prev.filter((d) => d !== dateStr));
      showNotification(`Data ${dateStr.split('-').reverse().join('/')} desbloqueada.`);
    } else {
      setBlockedDates((prev) => [...prev, dateStr]);
      showNotification(`Data ${dateStr.split('-').reverse().join('/')} bloqueada para agendamentos.`);
    }
  };

  const handleCancelAppointment = (id: string) => {
    setAppointments((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: 'cancelado' } : a))
    );
    showNotification('Agendamento cancelado. O horário foi liberado.');
  };

  // Computed filtered portfolio
  const filteredServices = useMemo(() => {
    if (selectedCategory === 'Todas') return services;
    return services.filter((s) => s.category === selectedCategory);
  }, [services, selectedCategory]);

  // Clients summary list derived from appointments
  const clientsList = useMemo(() => {
    const map: Record<string, ClientSummary> = {};
    appointments.forEach((apt) => {
      const key = apt.clientPhone.replace(/\D/g, '');
      if (!map[key]) {
        map[key] = {
          name: apt.clientName,
          phone: apt.clientPhone,
          totalAppointments: 0,
          lastService: apt.serviceName,
          lastDate: apt.date
        };
      }
      map[key].totalAppointments += 1;
      if (apt.date > map[key].lastDate) {
        map[key].lastDate = apt.date;
        map[key].lastService = apt.serviceName;
      }
    });
    return Object.values(map) as ClientSummary[];
  }, [appointments]);

  return (
    <div className="min-h-screen bg-[#12261D] text-[#F6F1EB] font-sans flex flex-col selection:bg-[#C66346] selection:text-white">
      {/* --- TOAST NOTIFICATION --- */}
      {toastMessage && (
        <div
          className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-5 py-4 rounded-xl shadow-2xl border transition-all duration-300 animate-bounce ${
            toastMessage.type === 'error'
              ? 'bg-red-900/90 text-red-100 border-red-700'
              : 'bg-[#C66346] text-white border-[#D97656]'
          }`}
        >
          {toastMessage.type === 'error' ? (
            <AlertCircle className="w-6 h-6 shrink-0" />
          ) : (
            <Sparkles className="w-6 h-6 shrink-0" />
          )}
          <span className="font-medium text-sm md:text-base">{toastMessage.msg}</span>
        </div>
      )}

      {/* --- HEADER NAVBAR --- */}
      <header className="sticky top-0 z-40 bg-[#12261D]/90 backdrop-blur-md border-b border-[#2A1910]/60 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          {/* Logo */}
          <div
            onClick={() => setActiveTab('portfolio')}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-[#3B2418] to-[#C66346] flex items-center justify-center shadow-md group-hover:scale-105 transition-transform border border-[#D97656]/30">
              <Scissors className="w-5 h-5 text-[#F6F1EB] rotate-45" />
            </div>
            <div>
              <h1 className="font-serif text-2xl md:text-3xl font-bold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-[#F6F1EB] via-[#E2C7B2] to-[#D97656]">
                AFRO ENCANTO
              </h1>
              <p className="text-[10px] tracking-widest uppercase text-[#D97656] font-semibold">
                Madureira • Rio de Janeiro
              </p>
            </div>
          </div>

          {/* Navigation Desktop */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium">
            <button
              onClick={() => setActiveTab('portfolio')}
              className={`transition-colors hover:text-[#D97656] ${
                activeTab === 'portfolio' ? 'text-[#D97656] font-semibold border-b-2 border-[#D97656] pb-1' : 'text-[#F6F1EB]/80'
              }`}
            >
              Início & Portfólio
            </button>
            <button
              onClick={() => {
                setBookingStep(1);
                setActiveTab('booking');
              }}
              className={`transition-colors hover:text-[#D97656] ${
                activeTab === 'booking' ? 'text-[#D97656] font-semibold border-b-2 border-[#D97656] pb-1' : 'text-[#F6F1EB]/80'
              }`}
            >
              Agendar Horário
            </button>
            <button
              onClick={() => setActiveTab('about')}
              className={`transition-colors hover:text-[#D97656] ${
                activeTab === 'about' ? 'text-[#D97656] font-semibold border-b-2 border-[#D97656] pb-1' : 'text-[#F6F1EB]/80'
              }`}
            >
              O Salão
            </button>
            <button
              onClick={() => setActiveTab('contact')}
              className={`transition-colors hover:text-[#D97656] ${
                activeTab === 'contact' ? 'text-[#D97656] font-semibold border-b-2 border-[#D97656] pb-1' : 'text-[#F6F1EB]/80'
              }`}
            >
              Localização
            </button>
          </nav>

          {/* Action Header Button */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setBookingStep(1);
                setActiveTab('booking');
              }}
              className="bg-gradient-to-r from-[#C66346] to-[#D97656] text-white px-5 py-2.5 rounded-full font-medium text-sm shadow-lg hover:shadow-[#C66346]/20 hover:scale-105 transition-all flex items-center gap-2"
            >
              <CalendarIcon className="w-4 h-4" />
              <span>Agendar Agora</span>
            </button>

            {isAdminLoggedIn ? (
              <button
                onClick={() => setActiveTab('admin')}
                className="bg-[#3B2418] text-[#F6F1EB] px-4 py-2.5 rounded-full border border-[#C66346]/40 hover:bg-[#2A1910] text-sm flex items-center gap-2"
              >
                <ShieldCheck className="w-4 h-4 text-[#D97656]" />
                <span className="hidden sm:inline">Painel Dra.</span>
              </button>
            ) : (
              <button
                onClick={() => setShowAdminModal(true)}
                title="Área da Proprietária"
                className="p-2.5 text-[#F6F1EB]/60 hover:text-[#D97656] hover:bg-[#183126] rounded-full transition-colors"
              >
                <Lock className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* Mobile Navigation Sub-bar */}
        <div className="md:hidden flex border-t border-[#2A1910]/40 bg-[#183126]/90 px-2 py-2 justify-around text-xs">
          <button
            onClick={() => setActiveTab('portfolio')}
            className={`px-3 py-1.5 rounded-lg ${
              activeTab === 'portfolio' ? 'bg-[#C66346] text-white font-semibold' : 'text-[#F6F1EB]/80'
            }`}
          >
            Portfólio
          </button>
          <button
            onClick={() => {
              setBookingStep(1);
              setActiveTab('booking');
            }}
            className={`px-3 py-1.5 rounded-lg ${
              activeTab === 'booking' ? 'bg-[#C66346] text-white font-semibold' : 'text-[#F6F1EB]/80'
            }`}
          >
            Agendamento
          </button>
          <button
            onClick={() => setActiveTab('about')}
            className={`px-3 py-1.5 rounded-lg ${
              activeTab === 'about' ? 'bg-[#C66346] text-white font-semibold' : 'text-[#F6F1EB]/80'
            }`}
          >
            Sobre
          </button>
          <button
            onClick={() => setActiveTab('contact')}
            className={`px-3 py-1.5 rounded-lg ${
              activeTab === 'contact' ? 'bg-[#C66346] text-white font-semibold' : 'text-[#F6F1EB]/80'
            }`}
          >
            Endereço
          </button>
        </div>
      </header>

      {/* --- MAIN CONTENT SWITCHER --- */}
      <main className="flex-grow">
        {/* ========================================================= */}
        {/* VIEW 1: PORTFOLIO & HOME PAGE                            */}
        {/* ========================================================= */}
        {activeTab === 'portfolio' && (
          <div>
            {/* HERO SECTION */}
            <section className="relative overflow-hidden bg-gradient-to-b from-[#12261D] via-[#183126] to-[#12261D] pt-12 pb-20 md:py-24 border-b border-[#2A1910]/50">
              <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#C66346_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />
              
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                  
                  {/* Left Column Text */}
                  <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#3B2418]/60 border border-[#C66346]/40 text-[#D97656] text-xs md:text-sm font-semibold uppercase tracking-wider">
                      <Sparkles className="w-4 h-4" />
                      Especialistas em Tranças Afro em Madureira - RJ
                    </div>

                    <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight text-[#F6F1EB]">
                      Sua beleza. <br />
                      <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#D97656] via-[#E2C7B2] to-[#C66346]">
                        Sua identidade.
                      </span>
                    </h1>

                    <p className="text-base sm:text-lg text-[#F6F1EB]/80 max-w-2xl mx-auto lg:mx-0 leading-relaxed font-light">
                      No <strong className="text-[#F6F1EB]">AFRO ENCANTO</strong>, transformamos tranças em verdadeiras obras de arte. Valorizamos suas raízes com técnicas modernas, cuidado extremo com a saúde do seu couro cabeludo e atendimento acolhedor no coração do Rio de Janeiro.
                    </p>

                    <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-4">
                      <button
                        onClick={() => {
                          setBookingStep(1);
                          setActiveTab('booking');
                        }}
                        className="w-full sm:w-auto px-8 py-4 rounded-full bg-gradient-to-r from-[#C66346] to-[#D97656] text-white font-semibold text-base shadow-xl hover:shadow-[#C66346]/30 hover:scale-105 transition-all flex items-center justify-center gap-3"
                      >
                        <CalendarIcon className="w-5 h-5" />
                        AGENDAR MEU HORÁRIO
                      </button>

                      <a
                        href={`https://wa.me/${config.whatsapp}?text=${encodeURIComponent('Olá, vim pelo site do AFRO ENCANTO e gostaria de tirar uma dúvida!')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="w-full sm:w-auto px-8 py-4 rounded-full bg-[#183126] border border-[#3B2418] hover:border-[#C66346] text-[#F6F1EB] font-medium text-base hover:bg-[#2A1910]/80 transition-all flex items-center justify-center gap-3"
                      >
                        <MessageSquare className="w-5 h-5 text-emerald-400" />
                        WhatsApp Direto
                      </a>
                    </div>

                    {/* Features badges */}
                    <div className="pt-8 grid grid-cols-3 gap-4 border-t border-[#2A1910] text-center lg:text-left">
                      <div>
                        <p className="font-serif text-2xl font-bold text-[#D97656]">100%</p>
                        <p className="text-xs text-[#F6F1EB]/70">Sem dor / Tração Leve</p>
                      </div>
                      <div>
                        <p className="font-serif text-2xl font-bold text-[#D97656]">7+</p>
                        <p className="text-xs text-[#F6F1EB]/70">Estilos de Tranças</p>
                      </div>
                      <div>
                        <p className="font-serif text-2xl font-bold text-[#D97656]">Agendamento</p>
                        <p className="text-xs text-[#F6F1EB]/70">100% Online & Automático</p>
                      </div>
                    </div>
                  </div>

                  {/* Right Column Showcase Card */}
                  <div className="lg:col-span-5 flex justify-center">
                    <div className="relative w-full max-w-md">
                      <div className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-[#C66346] to-[#3B2418] blur-xl opacity-50 animate-pulse" />
                      <div className="relative rounded-3xl bg-[#183126] p-4 border border-[#3B2418] shadow-2xl">
                        <img
                       src="https://images.pexels.com/photos/13767165/pexels-photo-13767165.jpeg?auto=compress&cs=tinysrgb&w=800"
                          alt="Trança Afro AFRO ENCANTO"
                          className="w-full h-96 object-cover rounded-2xl shadow-inner"
                        />
                        <div className="mt-4 p-4 rounded-xl bg-[#12261D] border border-[#2A1910] flex items-center justify-between">
                          <div>
                            <span className="text-xs text-[#D97656] uppercase tracking-wider font-semibold">
                              Destaque da Semana
                            </span>
                            <h3 className="font-serif text-lg font-bold text-[#F6F1EB]">
                              Knotless Box Braids
                            </h3>
                          </div>
                          <span className="text-sm font-bold bg-[#C66346]/20 text-[#D97656] px-3 py-1.5 rounded-full border border-[#C66346]/40">
                            A partir de R$ 240
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            </section>

            {/* CATALOG & PRICE TABLE SECTION */}
            <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center space-y-3 mb-12">
                <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#F6F1EB]">
                  Nosso Portfólio de Tranças & Valores
                </h2>
                <p className="text-[#F6F1EB]/70 max-w-xl mx-auto text-sm sm:text-base">
                  Escolha seu modelo favorito. Todos os trabalhos acompanham higienização prévia, finalização com pomada modeladora e muito carinho.
                </p>

                {/* Category Pills */}
                <div className="flex items-center justify-center gap-2 flex-wrap pt-6">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-all ${
                        selectedCategory === cat
                          ? 'bg-[#C66346] text-white shadow-md scale-105'
                          : 'bg-[#183126] text-[#F6F1EB]/70 border border-[#2A1910] hover:text-[#F6F1EB] hover:border-[#C66346]/40'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Services Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {filteredServices.map((svc) => (
                  <div
                    key={svc.id}
                    className="bg-[#183126] rounded-2xl border border-[#2A1910] overflow-hidden hover:border-[#C66346]/50 transition-all duration-300 hover:shadow-2xl flex flex-col group"
                  >
                    <div className="relative h-64 overflow-hidden">
                      <img
                        src={svc.image}
                        alt={svc.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute top-3 left-3 bg-[#12261D]/90 backdrop-blur-md text-[#D97656] text-xs font-semibold px-3 py-1 rounded-full border border-[#C66346]/30">
                        {svc.category}
                      </div>
                      {svc.popular && (
                        <div className="absolute top-3 right-3 bg-[#C66346] text-white text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 shadow-lg">
                          <Star className="w-3 h-3 fill-white" /> Favorito
                        </div>
                      )}
                    </div>

                    <div className="p-6 flex-grow flex flex-col justify-between space-y-4">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <h3 className="font-serif text-xl font-bold text-[#F6F1EB]">
                            {svc.name}
                          </h3>
                        </div>
                        <p className="text-xs text-[#F6F1EB]/70 leading-relaxed">
                          {svc.description}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-[#2A1910] space-y-3">
                        <div className="flex items-center justify-between text-xs text-[#F6F1EB]/80">
                          <span className="flex items-center gap-1.5 text-amber-200/90">
                            <Clock className="w-4 h-4 text-[#D97656]" />
                            {formatDuration(svc.duration)}
                          </span>

                          <span className="font-serif text-xl font-bold text-[#D97656]">
                            {svc.price > 0
                              ? `R$ ${svc.price.toFixed(2)}`
                              : 'Sob Consulta'}
                          </span>
                        </div>

                        <button
                          onClick={() => handleSelectServiceForBooking(svc)}
                          className="w-full py-3 rounded-xl bg-[#3B2418] hover:bg-[#C66346] text-[#F6F1EB] font-semibold text-sm transition-all flex items-center justify-center gap-2 group-hover:shadow-lg"
                        >
                          <CalendarIcon className="w-4 h-4" />
                          Agendar este modelo
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {filteredServices.length === 0 && (
                <div className="text-center py-16 text-[#F6F1EB]/60">
                  Nenhum modelo encontrado nesta categoria.
                </div>
              )}
            </section>
          </div>
        )}

        {/* ========================================================= */}
        {/* VIEW 2: AUTOMATED ONLINE BOOKING SYSTEM                   */}
        {/* ========================================================= */}
        {activeTab === 'booking' && (
          <div className="py-12 max-w-4xl mx-auto px-4 sm:px-6">
            {/* Header Banner */}
            <div className="text-center space-y-2 mb-8">
              <span className="text-xs uppercase tracking-widest text-[#D97656] font-bold">
                Agendamento Online Automático
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#F6F1EB]">
                Reserve Seu Horário no Salão
              </h2>
              <p className="text-sm text-[#F6F1EB]/70">
                Sem burocracia: escolha o procedimento, a data e confirme em menos de 1 minuto.
              </p>
            </div>

            {/* STEPS WIZARD PROGRESS BAR */}
            <div className="flex items-center justify-between mb-8 bg-[#183126] p-4 rounded-2xl border border-[#2A1910]">
              {[
                { num: 1, title: 'Modelo' },
                { num: 2, title: 'Data' },
                { num: 3, title: 'Horário' },
                { num: 4, title: 'Seus Dados' }
              ].map((step) => (
                <div key={step.num} className="flex items-center gap-2">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
                      bookingStep === step.num
                        ? 'bg-[#C66346] text-white ring-4 ring-[#C66346]/20'
                        : bookingStep > step.num
                        ? 'bg-[#3B2418] text-emerald-400'
                        : 'bg-[#12261D] text-[#F6F1EB]/40'
                    }`}
                  >
                    {bookingStep > step.num ? <Check className="w-4 h-4" /> : step.num}
                  </div>
                  <span
                    className={`hidden sm:inline text-xs font-medium ${
                      bookingStep === step.num ? 'text-[#F6F1EB] font-bold' : 'text-[#F6F1EB]/50'
                    }`}
                  >
                    {step.title}
                  </span>
                </div>
              ))}
            </div>

            {/* STEP 1: SELECT MODEL */}
            {bookingStep === 1 && (
              <div className="bg-[#183126] rounded-3xl p-6 sm:p-8 border border-[#2A1910] space-y-6">
                <h3 className="font-serif text-xl font-bold text-[#F6F1EB] border-b border-[#2A1910] pb-3">
                  Passo 1: Selecione o Modelo de Trança
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {services.map((svc) => (
                    <div
                      key={svc.id}
                      onClick={() => {
                        setSelectedService(svc);
                        setBookingStep(2);
                      }}
                      className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-center gap-4 ${
                        selectedService?.id === svc.id
                          ? 'border-[#C66346] bg-[#3B2418]/60 ring-2 ring-[#C66346]/30'
                          : 'border-[#2A1910] bg-[#12261D] hover:border-[#C66346]/50'
                      }`}
                    >
                      <img
                        src={svc.image}
                        alt={svc.name}
                        className="w-16 h-16 rounded-xl object-cover shrink-0"
                      />
                      <div className="flex-grow">
                        <h4 className="font-semibold text-sm text-[#F6F1EB]">{svc.name}</h4>
                        <div className="flex items-center gap-3 mt-1 text-xs">
                          <span className="text-[#D97656] font-bold">
                            R$ {svc.price ? svc.price.toFixed(2) : 'Sob Consulta'}
                          </span>
                          <span className="text-[#F6F1EB]/60 flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {formatDuration(svc.duration)}
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-[#F6F1EB]/40 shrink-0" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 2: CHOOSE DATE */}
            {bookingStep === 2 && (
              <div className="bg-[#183126] rounded-3xl p-6 sm:p-8 border border-[#2A1910] space-y-6">
                <div className="flex items-center justify-between border-b border-[#2A1910] pb-3">
                  <div>
                    <h3 className="font-serif text-xl font-bold text-[#F6F1EB]">
                      Passo 2: Escolha a Data
                    </h3>
                    <p className="text-xs text-[#D97656] mt-0.5">
                      Modelo selecionado: <strong>{selectedService?.name}</strong> ({formatDuration(selectedService?.duration)})
                    </p>
                  </div>
                  <button
                    onClick={() => setBookingStep(1)}
                    className="text-xs text-[#F6F1EB]/60 hover:text-[#D97656] underline"
                  >
                    Trocar modelo
                  </button>
                </div>

                <div className="space-y-4">
                  <label className="block text-sm font-medium text-[#F6F1EB]">
                    Selecione o dia do seu atendimento:
                  </label>
                  <input
                    type="date"
                    min={new Date().toISOString().split('T')[0]}
                    value={bookingDate}
                    onChange={(e) => {
                      setBookingDate(e.target.value);
                      setBookingTime(''); // reset time slot selection
                    }}
                    className="w-full bg-[#12261D] border border-[#2A1910] rounded-xl px-4 py-3 text-[#F6F1EB] focus:border-[#C66346] focus:outline-none"
                  />
                  
                  {bookingDate && blockedDates.includes(bookingDate) && (
                    <div className="p-4 rounded-xl bg-red-900/30 border border-red-700/50 text-red-200 text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      Esta data foi bloqueada pela administração do salão. Por favor, escolha outro dia.
                    </div>
                  )}

                  <div className="flex justify-between pt-4">
                    <button
                      onClick={() => setBookingStep(1)}
                      className="px-6 py-2.5 rounded-xl bg-[#12261D] text-[#F6F1EB]/80 text-sm font-medium"
                    >
                      Voltar
                    </button>
                    <button
                      disabled={!bookingDate || blockedDates.includes(bookingDate)}
                      onClick={() => setBookingStep(3)}
                      className="px-6 py-2.5 rounded-xl bg-[#C66346] disabled:opacity-40 text-white font-semibold text-sm hover:bg-[#D97656] transition-colors"
                    >
                      Continuar para Horários
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: CHOOSE TIME SLOT */}
            {bookingStep === 3 && (
              <div className="bg-[#183126] rounded-3xl p-6 sm:p-8 border border-[#2A1910] space-y-6">
                <div className="flex items-center justify-between border-b border-[#2A1910] pb-3">
                  <div>
                    <h3 className="font-serif text-xl font-bold text-[#F6F1EB]">
                      Passo 3: Escolha o Horário Livre
                    </h3>
                    <p className="text-xs text-[#F6F1EB]/70 mt-0.5">
                      Data: <strong>{bookingDate.split('-').reverse().join('/')}</strong> | Procedimento: <strong>{selectedService?.name}</strong>
                    </p>
                  </div>
                  <button
                    onClick={() => setBookingStep(2)}
                    className="text-xs text-[#F6F1EB]/60 hover:text-[#D97656] underline"
                  >
                    Alterar data
                  </button>
                </div>

                <div className="space-y-4">
                  <p className="text-xs text-[#D97656]">
                    * Exibindo apenas horários livres calculados com base na duração do seu serviço ({formatDuration(selectedService?.duration)}) e no encerramento do salão às {config.closingTime}h.
                  </p>

                  {availableTimeSlots.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                      {availableTimeSlots.map((slot) => (
                        <button
                          key={slot}
                          onClick={() => setBookingTime(slot)}
                          className={`py-3 px-4 rounded-xl border text-sm font-bold transition-all flex items-center justify-center gap-2 ${
                            bookingTime === slot
                              ? 'bg-[#C66346] text-white border-[#D97656] ring-2 ring-[#C66346]/40 scale-105'
                              : 'bg-[#12261D] text-[#F6F1EB] border-[#2A1910] hover:border-[#C66346]/50'
                          }`}
                        >
                          <Clock className="w-4 h-4 text-[#D97656]" />
                          {slot}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="p-8 text-center bg-[#12261D] rounded-2xl border border-[#2A1910] space-y-2">
                      <AlertCircle className="w-8 h-8 text-[#D97656] mx-auto" />
                      <p className="text-sm font-semibold text-[#F6F1EB]">
                        Nenhum horário disponível para esta data.
                      </p>
                      <p className="text-xs text-[#F6F1EB]/60">
                        Os horários podem estar ocupados ou o tempo de duração da trança ultrapassa o encerramento do salão. Tente escolher outro dia!
                      </p>
                    </div>
                  )}

                  <div className="flex justify-between pt-6 border-t border-[#2A1910]">
                    <button
                      onClick={() => setBookingStep(2)}
                      className="px-6 py-2.5 rounded-xl bg-[#12261D] text-[#F6F1EB]/80 text-sm font-medium"
                    >
                      Voltar
                    </button>
                    <button
                      disabled={!bookingTime}
                      onClick={() => setBookingStep(4)}
                      className="px-6 py-2.5 rounded-xl bg-[#C66346] disabled:opacity-40 text-white font-semibold text-sm hover:bg-[#D97656] transition-colors"
                    >
                      Preencher Dados
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 4: CLIENT DETAILS FORM */}
            {bookingStep === 4 && (
              <div className="bg-[#183126] rounded-3xl p-6 sm:p-8 border border-[#2A1910] space-y-6">
                <div className="border-b border-[#2A1910] pb-3">
                  <h3 className="font-serif text-xl font-bold text-[#F6F1EB]">
                    Passo 4: Seus Dados para Confirmação
                  </h3>
                  <p className="text-xs text-[#F6F1EB]/70 mt-1">
                    Trança: <strong>{selectedService?.name}</strong> | Data: <strong>{bookingDate.split('-').reverse().join('/')}</strong> às <strong>{bookingTime}h</strong>
                  </p>
                </div>

                <form onSubmit={handleConfirmBooking} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#F6F1EB] uppercase tracking-wider mb-1">
                      Seu Nome Completo *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Taís Araújo da Silva"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      className="w-full bg-[#12261D] border border-[#2A1910] rounded-xl px-4 py-3 text-[#F6F1EB] focus:border-[#C66346] focus:outline-none text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#F6F1EB] uppercase tracking-wider mb-1">
                      Telefone / WhatsApp (Com DDD) *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="Ex: (21) 98765-4321"
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      className="w-full bg-[#12261D] border border-[#2A1910] rounded-xl px-4 py-3 text-[#F6F1EB] focus:border-[#C66346] focus:outline-none text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#F6F1EB] uppercase tracking-wider mb-1">
                      Observações (Opcional)
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Ex: Cor do jumbo de preferência, comprimento na cintura, sensibilidade no couro cabeludo..."
                      value={clientNotes}
                      onChange={(e) => setClientNotes(e.target.value)}
                      className="w-full bg-[#12261D] border border-[#2A1910] rounded-xl px-4 py-3 text-[#F6F1EB] focus:border-[#C66346] focus:outline-none text-sm resize-none"
                    />
                  </div>

                  <div className="flex justify-between pt-6 border-t border-[#2A1910]">
                    <button
                      type="button"
                      onClick={() => setBookingStep(3)}
                      className="px-6 py-2.5 rounded-xl bg-[#12261D] text-[#F6F1EB]/80 text-sm font-medium"
                    >
                      Voltar
                    </button>
                    <button
                      type="submit"
                      className="px-8 py-3 rounded-xl bg-gradient-to-r from-[#C66346] to-[#D97656] text-white font-bold text-sm shadow-xl hover:scale-105 transition-all"
                    >
                      CONFIRMAR AGENDAMENTO
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* STEP 5: SUCCESS CONFIRMATION MODAL CARD */}
            {bookingStep === 5 && completedBooking && (
              <div className="bg-[#183126] rounded-3xl p-6 sm:p-10 border border-[#C66346]/50 shadow-2xl space-y-6 text-center animate-fade-in">
                <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-10 h-10" />
                </div>

                <div className="space-y-2">
                  <h3 className="font-serif text-3xl font-bold text-[#F6F1EB]">
                    Agendamento Confirmado!
                  </h3>
                  <p className="text-sm text-[#F6F1EB]/80 max-w-md mx-auto">
                    Seu horário no AFRO ENCANTO em Madureira já foi reservado e bloqueado no sistema.
                  </p>
                </div>

                {/* Summary Box */}
                <div className="bg-[#12261D] p-5 rounded-2xl border border-[#2A1910] text-left max-w-md mx-auto space-y-3 text-xs sm:text-sm">
                  <div className="flex justify-between border-b border-[#2A1910] pb-2">
                    <span className="text-[#F6F1EB]/60">Cliente:</span>
                    <strong className="text-[#F6F1EB]">{completedBooking.clientName}</strong>
                  </div>
                  <div className="flex justify-between border-b border-[#2A1910] pb-2">
                    <span className="text-[#F6F1EB]/60">Serviço:</span>
                    <strong className="text-[#F6F1EB]">{completedBooking.serviceName}</strong>
                  </div>
                  <div className="flex justify-between border-b border-[#2A1910] pb-2">
                    <span className="text-[#F6F1EB]/60">Data & Horário:</span>
                    <strong className="text-[#D97656]">
                      {completedBooking.date.split('-').reverse().join('/')} às {completedBooking.startTime}h
                    </strong>
                  </div>
                  <div className="flex justify-between border-b border-[#2A1910] pb-2">
                    <span className="text-[#F6F1EB]/60">Término Estimado:</span>
                    <strong className="text-[#F6F1EB]">{completedBooking.endTime}h</strong>
                  </div>
                  <div className="flex justify-between border-b border-[#2A1910] pb-2">
                    <span className="text-[#F6F1EB]/60">Endereço do Salão:</span>
                    <strong className="text-[#F6F1EB] text-right">{config.address} - Madureira/RJ</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#F6F1EB]/60">Valor Total:</span>
                    <strong className="text-[#D97656] text-base">
                      R$ {completedBooking.price ? completedBooking.price.toFixed(2) : 'Sob Consulta'}
                    </strong>
                  </div>
                </div>

                <div className="space-y-3 pt-2 max-w-md mx-auto">
                  <a
                    href={getWhatsAppMessageUrl(completedBooking)}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-xl flex items-center justify-center gap-3 transition-all"
                  >
                    <MessageSquare className="w-5 h-5" />
                    Enviar Comprovante no WhatsApp do Salão
                  </a>

                  <button
                    onClick={() => {
                      setBookingStep(1);
                      setActiveTab('portfolio');
                    }}
                    className="w-full py-3 rounded-2xl bg-[#12261D] text-[#F6F1EB]/80 font-medium text-xs hover:text-[#F6F1EB]"
                  >
                    Voltar para o Início
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* VIEW 3: ABOUT SALON                                      */}
        {/* ========================================================= */}
        {activeTab === 'about' && (
          <div className="py-16 max-w-5xl mx-auto px-4 sm:px-6 space-y-12">
            <div className="text-center space-y-3">
              <span className="text-xs uppercase tracking-widest text-[#D97656] font-bold">
                Tradição & Cuidado Afro em Madureira
              </span>
              <h2 className="font-serif text-3xl sm:text-5xl font-bold text-[#F6F1EB]">
                Sobre o AFRO ENCANTO
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              <img
                src="https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?auto=format&fit=crop&w=800&q=80"
                alt="Salão Afro Encanto"
                className="rounded-3xl border border-[#3B2418] shadow-2xl h-96 w-full object-cover"
              />
              <div className="space-y-4 text-[#F6F1EB]/80 text-sm sm:text-base leading-relaxed">
                <p>
                  Localizado no coração de <strong>Madureira, Rio de Janeiro</strong>, o <strong className="text-[#F6F1EB]">AFRO ENCANTO</strong> é um espaço inteiramente dedicado a exaltar a ancestralidade, a autoestima e a beleza única de cada mulher.
                </p>
                <p>
                  Especializados em Knotless Box Braids, Boho Braids, Gypsy Braids e Penteados Nagô, priorizamos a saúde capilar. Nossas técnicas garantem leveza sem tração dolorosa e durabilidade incrível.
                </p>
                <div className="pt-2 flex flex-col gap-2">
                  <div className="flex items-center gap-3 text-xs text-[#D97656]">
                    <Check className="w-4 h-4" /> Ambiente climatizado e aconchegante
                  </div>
                  <div className="flex items-center gap-3 text-xs text-[#D97656]">
                    <Check className="w-4 h-4" /> Produtos e jumbos de alta qualidade
                  </div>
                  <div className="flex items-center gap-3 text-xs text-[#D97656]">
                    <Check className="w-4 h-4" /> Atendimento pontual e individualizado
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* VIEW 4: LOCATION & CONTACT                                */}
        {/* ========================================================= */}
        {activeTab === 'contact' && (
          <div className="py-16 max-w-5xl mx-auto px-4 sm:px-6 space-y-12">
            <div className="text-center space-y-3">
              <span className="text-xs uppercase tracking-widest text-[#D97656] font-bold">
                Venha nos visitar
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#F6F1EB]">
                Endereço & Contato
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="bg-[#183126] p-8 rounded-3xl border border-[#2A1910] space-y-6">
                <div className="flex items-start gap-4">
                  <MapPin className="w-6 h-6 text-[#D97656] shrink-0 mt-1" />
                  <div>
                    <h4 className="font-bold text-[#F6F1EB]">Endereço em Madureira</h4>
                    <p className="text-sm text-[#F6F1EB]/70 mt-1">{config.address}</p>
                    <p className="text-sm text-[#F6F1EB]/70">{config.cityState} - CEP {config.zipCode}</p>
                    <p className="text-xs text-[#D97656] mt-2 font-medium">{config.reference}</p>
                  </div>
                </div>

                <div className="flex items-start gap-4 border-t border-[#2A1910] pt-4">
                  <Phone className="w-6 h-6 text-[#D97656] shrink-0 mt-1" />
                  <div>
                    <h4 className="font-bold text-[#F6F1EB]">Telefone & WhatsApp</h4>
                    <p className="text-sm text-[#F6F1EB]/70 mt-1">{config.displayPhone}</p>
                  </div>
                </div>

                <div className="flex items-start gap-4 border-t border-[#2A1910] pt-4">
                  <Clock className="w-6 h-6 text-[#D97656] shrink-0 mt-1" />
                  <div>
                    <h4 className="font-bold text-[#F6F1EB]">Horário de Atendimento</h4>
                    <p className="text-sm text-[#F6F1EB]/70 mt-1">
                      Segunda a Sábado: {config.openingTime} às {config.closingTime}
                    </p>
                    <p className="text-xs text-[#F6F1EB]/50">Domingos e Feriados: Sob agendamento especial</p>
                  </div>
                </div>
              </div>

              {/* Map Placeholder Graphic */}
              <div className="bg-[#183126] rounded-3xl border border-[#2A1910] p-6 flex flex-col justify-between relative overflow-hidden min-h-[300px]">
                <div className="absolute inset-0 bg-cover bg-center opacity-30" style={{ backgroundImage: `url('https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?auto=format&fit=crop&w=800&q=80')` }} />
                <div className="relative z-10 space-y-2">
                  <span className="bg-[#C66346] text-white text-xs px-3 py-1 rounded-full font-bold">
                    Madureira / RJ
                  </span>
                  <h3 className="font-serif text-2xl font-bold text-[#F6F1EB]">
                    Facilidade de Acesso
                  </h3>
                  <p className="text-xs text-[#F6F1EB]/80">
                    Próximo ao Madureira Shopping, com fácil acesso por trem, BRT e ônibus de toda a Zona Norte e Baixada Fluminense.
                  </p>
                </div>

                <a
                  href={`https://maps.google.com/?q=${encodeURIComponent(config.address + ' ' + config.cityState)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="relative z-10 mt-6 py-3 px-6 rounded-xl bg-[#3B2418] hover:bg-[#C66346] text-[#F6F1EB] font-bold text-sm text-center transition-all flex items-center justify-center gap-2"
                >
                  <ExternalLink className="w-4 h-4" />
                  Abrir no Google Maps
                </a>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* VIEW 5: PRIVATE OWNER ADMIN DASHBOARD                     */}
        {/* ========================================================= */}
        {activeTab === 'admin' && isAdminLoggedIn && (
          <div className="py-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            {/* Top Admin Header Bar */}
            <div className="bg-[#183126] p-6 rounded-3xl border border-[#3B2418] flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-[#C66346] text-white flex items-center justify-center shadow-lg">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="font-serif text-2xl font-bold text-[#F6F1EB]">
                    Painel Exclusivo da Proprietária
                  </h2>
                  <p className="text-xs text-[#D97656]">
                    Gerenciamento único da agenda, catálogo e disponibilidades do AFRO ENCANTO
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  setIsAdminLoggedIn(false);
                  setActiveTab('portfolio');
                  showNotification('Sessão encerrada com segurança.');
                }}
                className="px-4 py-2 rounded-xl bg-[#12261D] hover:bg-red-950 text-red-200 text-xs font-semibold flex items-center gap-2 border border-red-900/40"
              >
                <LogOut className="w-4 h-4" /> Sair do Painel
              </button>
            </div>

            {/* Admin Tabs */}
            <div className="flex items-center gap-2 border-b border-[#2A1910] pb-2 overflow-x-auto">
              {[
                { id: 'agenda', label: 'Agenda & Horários', icon: CalendarIcon },
                { id: 'catalog', label: 'Catálogo de Tranças', icon: Scissors },
                { id: 'availability', label: 'Bloqueios & Horários', icon: Clock },
                { id: 'clients', label: 'Histórico de Clientes', icon: User },
                { id: 'settings', label: 'Configurações WhatsApp', icon: Settings }
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setAdminTab(tab.id)}
                    className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 whitespace-nowrap ${
                      adminTab === tab.id
                        ? 'bg-[#C66346] text-white shadow-md'
                        : 'bg-[#183126] text-[#F6F1EB]/70 hover:text-[#F6F1EB]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* TAB CONTENT 1: AGENDA & AGENDAMENTOS */}
            {adminTab === 'agenda' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-xl font-bold text-[#F6F1EB]">
                    Todos os Agendamentos Cadastrados ({appointments.length})
                  </h3>
                </div>

                <div className="bg-[#183126] rounded-3xl border border-[#2A1910] overflow-hidden shadow-xl">
                  {appointments.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs sm:text-sm text-[#F6F1EB]">
                        <thead className="bg-[#12261D] text-[#D97656] uppercase tracking-wider font-semibold border-b border-[#2A1910]">
                          <tr>
                            <th className="p-4">Cliente</th>
                            <th className="p-4">WhatsApp</th>
                            <th className="p-4">Trança / Serviço</th>
                            <th className="p-4">Data & Horário</th>
                            <th className="p-4">Duração</th>
                            <th className="p-4">Valor</th>
                            <th className="p-4">Status</th>
                            <th className="p-4 text-right">Ações</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#2A1910]">
                          {appointments.map((apt) => (
                            <tr key={apt.id} className="hover:bg-[#12261D]/50 transition-colors">
                              <td className="p-4 font-bold">{apt.clientName}</td>
                              <td className="p-4 font-mono text-xs">{apt.clientPhone}</td>
                              <td className="p-4 text-[#D97656] font-medium">{apt.serviceName}</td>
                              <td className="p-4 whitespace-nowrap">
                                <strong>{apt.date.split('-').reverse().join('/')}</strong>
                                <span className="block text-xs text-[#F6F1EB]/60">
                                  {apt.startTime}h - {apt.endTime}h
                                </span>
                              </td>
                              <td className="p-4 text-xs">{formatDuration(apt.duration)}</td>
                              <td className="p-4 font-bold text-emerald-400">
                                R$ {apt.price ? apt.price.toFixed(2) : 'Sob Consulta'}
                              </td>
                              <td className="p-4">
                                <span
                                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                                    apt.status === 'confirmado'
                                      ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                                      : 'bg-red-950 text-red-400 border border-red-800'
                                  }`}
                                >
                                  {apt.status}
                                </span>
                              </td>
                              <td className="p-4 text-right space-x-2">
                                <a
                                  href={`https://wa.me/55${apt.clientPhone.replace(/\D/g, '')}?text=${encodeURIComponent(
                                    `Olá ${apt.clientName}, mensagem do salão AFRO ENCANTO sobre seu agendamento de ${apt.serviceName} no dia ${apt.date.split('-').reverse().join('/')} às ${apt.startTime}h.`
                                  )}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="p-2 rounded-lg bg-emerald-900/50 hover:bg-emerald-800 text-emerald-300 inline-flex items-center justify-center"
                                  title="Enviar mensagem no WhatsApp"
                                >
                                  <MessageSquare className="w-4 h-4" />
                                </a>

                                {apt.status !== 'cancelado' && (
                                  <button
                                    onClick={() => handleCancelAppointment(apt.id)}
                                    className="p-2 rounded-lg bg-red-900/50 hover:bg-red-800 text-red-300 inline-flex items-center justify-center"
                                    title="Cancelar agendamento e liberar horário"
                                  >
                                    <X className="w-4 h-4" />
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="p-12 text-center text-[#F6F1EB]/60">
                      Nenhum agendamento registrado ainda.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB CONTENT 2: CATALOG MANAGEMENT */}
            {adminTab === 'catalog' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-serif text-xl font-bold text-[#F6F1EB]">
                      Gerenciamento de Modelos, Preços e Fotos
                    </h3>
                    <p className="text-xs text-[#F6F1EB]/70">
                      Cadastre novos estilos de tranças ou altere a duração e valor cobrado.
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setEditingService({
                        name: '',
                        category: 'Box Braids',
                        duration: 180,
                        price: 200,
                        description: '',
                        image: 'https://images.unsplash.com/photo-1605980776566-0495564c865f?auto=format&fit=crop&w=800&q=80',
                        popular: false
                      });
                      setShowServiceModal(true);
                    }}
                    className="px-4 py-2.5 rounded-xl bg-[#C66346] hover:bg-[#D97656] text-white text-xs font-bold flex items-center gap-2 shadow-lg"
                  >
                    <Plus className="w-4 h-4" /> Adicionar Novo Modelo
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {services.map((svc) => (
                    <div
                      key={svc.id}
                      className="bg-[#183126] rounded-2xl border border-[#2A1910] p-5 flex flex-col justify-between space-y-4"
                    >
                      <div className="flex items-center gap-4">
                        <img
                          src={svc.image}
                          alt={svc.name}
                          className="w-16 h-16 rounded-xl object-cover shrink-0"
                        />
                        <div>
                          <span className="text-[10px] text-[#D97656] font-bold uppercase">
                            {svc.category}
                          </span>
                          <h4 className="font-serif font-bold text-base text-[#F6F1EB]">
                            {svc.name}
                          </h4>
                          <p className="text-xs text-emerald-400 font-bold mt-0.5">
                            R$ {svc.price ? svc.price.toFixed(2) : 'Sob Consulta'} | {formatDuration(svc.duration)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#2A1910]">
                        <button
                          onClick={() => {
                            setEditingService(svc);
                            setShowServiceModal(true);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#3B2418] hover:bg-[#C66346] text-xs font-semibold text-[#F6F1EB] flex items-center gap-1.5"
                        >
                          <Edit className="w-3.5 h-3.5" /> Editar
                        </button>
                        <button
                          onClick={() => handleDeleteService(svc.id)}
                          className="px-3 py-1.5 rounded-lg bg-red-950 hover:bg-red-900 text-xs font-semibold text-red-200 flex items-center gap-1.5 border border-red-800/40"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Excluir
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB CONTENT 3: AVAILABILITY & BLOCKED DATES */}
            {adminTab === 'availability' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Horários de Atendimento */}
                <div className="bg-[#183126] p-6 rounded-3xl border border-[#2A1910] space-y-4">
                  <h3 className="font-serif text-lg font-bold text-[#F6F1EB]">
                    Horário Geral de Funcionamento
                  </h3>
                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block text-[#F6F1EB]/70 mb-1">Abertura:</label>
                      <input
                        type="time"
                        value={config.openingTime}
                        onChange={(e) => setConfig({ ...config, openingTime: e.target.value })}
                        className="w-full bg-[#12261D] border border-[#2A1910] rounded-xl p-2.5 text-[#F6F1EB]"
                      />
                    </div>
                    <div>
                      <label className="block text-[#F6F1EB]/70 mb-1">Encerramento:</label>
                      <input
                        type="time"
                        value={config.closingTime}
                        onChange={(e) => setConfig({ ...config, closingTime: e.target.value })}
                        className="w-full bg-[#12261D] border border-[#2A1910] rounded-xl p-2.5 text-[#F6F1EB]"
                      />
                    </div>
                  </div>

                  <p className="text-xs text-[#D97656] pt-2">
                    * Os horários calculados para agendamento automático respeitam impreterivelmente estes limites.
                  </p>
                </div>

                {/* Bloqueio de Datas Específicas */}
                <div className="bg-[#183126] p-6 rounded-3xl border border-[#2A1910] space-y-4">
                  <h3 className="font-serif text-lg font-bold text-[#F6F1EB]">
                    Bloquear Datas no Calendário (Folgas / Feriados)
                  </h3>
                  <div className="flex gap-2">
                    <input
                      type="date"
                      value={newBlockedDate}
                      onChange={(e) => setNewBlockedDate(e.target.value)}
                      className="bg-[#12261D] border border-[#2A1910] rounded-xl px-4 py-2.5 text-xs text-[#F6F1EB] flex-grow"
                    />
                    <button
                      onClick={() => {
                        if (newBlockedDate) {
                          handleToggleBlockDate(newBlockedDate);
                          setNewBlockedDate('');
                        }
                      }}
                      className="px-4 py-2.5 rounded-xl bg-[#C66346] text-white text-xs font-bold"
                    >
                      Bloquear Data
                    </button>
                  </div>

                  <div className="space-y-2 pt-2">
                    <p className="text-xs font-semibold text-[#F6F1EB]/70">Datas atualmente bloqueadas:</p>
                    {blockedDates.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {blockedDates.map((d) => (
                          <span
                            key={d}
                            className="bg-red-950 text-red-200 border border-red-800 text-xs px-3 py-1 rounded-full flex items-center gap-2"
                          >
                            {d.split('-').reverse().join('/')}
                            <button
                              onClick={() => handleToggleBlockDate(d)}
                              className="hover:text-white"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[#F6F1EB]/40">Nenhuma data bloqueada manualmente.</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB CONTENT 4: CLIENTS HISTORY */}
            {adminTab === 'clients' && (
              <div className="space-y-6">
                <h3 className="font-serif text-xl font-bold text-[#F6F1EB]">
                  Histórico de Clientes Cadastradas ({clientsList.length})
                </h3>
                <div className="bg-[#183126] rounded-3xl border border-[#2A1910] overflow-hidden">
                  <table className="w-full text-left text-xs sm:text-sm text-[#F6F1EB]">
                    <thead className="bg-[#12261D] text-[#D97656] uppercase tracking-wider font-semibold border-b border-[#2A1910]">
                      <tr>
                        <th className="p-4">Nome da Cliente</th>
                        <th className="p-4">WhatsApp</th>
                        <th className="p-4">Total de Visitas</th>
                        <th className="p-4">Último Serviço Realizado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#2A1910]">
                      {clientsList.map((client, idx) => (
                        <tr key={idx} className="hover:bg-[#12261D]/40">
                          <td className="p-4 font-bold">{client.name}</td>
                          <td className="p-4 font-mono">{client.phone}</td>
                          <td className="p-4 font-bold text-[#D97656]">{client.totalAppointments} atendimento(s)</td>
                          <td className="p-4 text-[#F6F1EB]/80">{client.lastService}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB CONTENT 5: SETTINGS & WHATSAPP API */}
            {adminTab === 'settings' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-[#183126] p-6 rounded-3xl border border-[#2A1910] space-y-4">
                  <h3 className="font-serif text-lg font-bold text-[#F6F1EB]">
                    Dados do Salão & Senha Administrativa
                  </h3>
                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="block text-[#F6F1EB]/70 mb-1">WhatsApp Oficial do Salão (com DDD):</label>
                      <input
                        type="text"
                        value={config.whatsapp}
                        onChange={(e) => setConfig({ ...config, whatsapp: e.target.value })}
                        className="w-full bg-[#12261D] border border-[#2A1910] rounded-xl p-2.5 text-[#F6F1EB]"
                      />
                    </div>
                    <div>
                      <label className="block text-[#F6F1EB]/70 mb-1">Endereço Completo em Madureira:</label>
                      <input
                        type="text"
                        value={config.address}
                        onChange={(e) => setConfig({ ...config, address: e.target.value })}
                        className="w-full bg-[#12261D] border border-[#2A1910] rounded-xl p-2.5 text-[#F6F1EB]"
                      />
                    </div>
                    <div>
                      <label className="block text-[#F6F1EB]/70 mb-1">Senha de Acesso do Painel:</label>
                      <input
                        type="password"
                        value={config.adminPassword}
                        onChange={(e) => setConfig({ ...config, adminPassword: e.target.value })}
                        className="w-full bg-[#12261D] border border-[#2A1910] rounded-xl p-2.5 text-[#F6F1EB]"
                      />
                    </div>
                  </div>
                </div>

                {/* WHATSAPP API INTEGRATION GUIDE & WEBHOOK HOOKUP */}
                <div className="bg-[#183126] p-6 rounded-3xl border border-[#3B2418] space-y-4">
                  <div className="flex items-center gap-2 text-emerald-400">
                    <MessageSquare className="w-5 h-5" />
                    <h3 className="font-serif text-lg font-bold text-[#F6F1EB]">
                      Integração de Mensagens Automáticas (WhatsApp API)
                    </h3>
                  </div>
                  <p className="text-xs text-[#F6F1EB]/70 leading-relaxed">
                    O sistema já está preparado para enviar confirmações 100% automáticas via Z-API, Evolution API ou WhatsApp Business Cloud API.
                  </p>
                  
                  <div className="bg-[#12261D] p-3 rounded-xl border border-[#2A1910]">
                    <span className="text-[10px] text-[#D97656] font-mono block mb-1">Exemplo de payload Webhook enviado:</span>
                    <pre className="text-[10px] text-emerald-300 font-mono overflow-x-auto p-2 bg-black/40 rounded">
{`{
  "phone": "5521999999999",
  "message": "Olá! Seu agendamento para Knotless Box Braids no AFRO ENCANTO foi confirmado com sucesso para o dia 20/11 às 09:00h."
}`}
                    </pre>
                  </div>

                  <p className="text-[11px] text-[#F6F1EB]/50">
                    💡 <em>Nota: Soluções de envio direto via `wa.me` são 100% gratuitas. APIs oficiais dependem da contratação do plano do provedor da API.</em>
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* --- SERVICE MODAL FOR ADD/EDIT (ADMIN) --- */}
      {showServiceModal && editingService && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#183126] border border-[#3B2418] rounded-3xl p-6 w-full max-w-lg space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#2A1910] pb-3">
              <h3 className="font-serif text-xl font-bold text-[#F6F1EB]">
                {editingService.id ? 'Editar Modelo' : 'Cadastrar Novo Modelo'}
              </h3>
              <button
                onClick={() => setShowServiceModal(false)}
                className="text-[#F6F1EB]/60 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveService} className="space-y-3 text-xs">
              <div>
                <label className="block text-[#F6F1EB]/70 mb-1">Nome do Modelo *</label>
                <input
                  type="text"
                  required
                  value={editingService.name}
                  onChange={(e) => setEditingService((current) => current ? { ...current, name: e.target.value } : current)}
                  className="w-full bg-[#12261D] border border-[#2A1910] rounded-xl p-2.5 text-[#F6F1EB]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#F6F1EB]/70 mb-1">Categoria *</label>
                  <select
                    value={editingService.category}
                    onChange={(e) => setEditingService((current) => current ? { ...current, category: e.target.value } : current)}
                    className="w-full bg-[#12261D] border border-[#2A1910] rounded-xl p-2.5 text-[#F6F1EB]"
                  >
                    {CATEGORIES.filter((c) => c !== 'Todas').map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[#F6F1EB]/70 mb-1">Preço R$ (0 = Sob Consulta)</label>
                  <input
                    type="number"
                    value={editingService.price}
                    onChange={(e) => setEditingService((current) => current ? { ...current, price: Number(e.target.value) } : current)}
                    className="w-full bg-[#12261D] border border-[#2A1910] rounded-xl p-2.5 text-[#F6F1EB]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#F6F1EB]/70 mb-1">Duração estimada em Minutos (Ex: 240 = 4h)</label>
                <input
                  type="number"
                  step="30"
                  value={editingService.duration}
                  onChange={(e) => setEditingService((current) => current ? { ...current, duration: Number(e.target.value) } : current)}
                  className="w-full bg-[#12261D] border border-[#2A1910] rounded-xl p-2.5 text-[#F6F1EB]"
                />
              </div>

              <div>
                <label className="block text-[#F6F1EB]/70 mb-1">URL da Foto</label>
                <input
                  type="url"
                  value={editingService.image}
                  onChange={(e) => setEditingService((current) => current ? { ...current, image: e.target.value } : current)}
                  className="w-full bg-[#12261D] border border-[#2A1910] rounded-xl p-2.5 text-[#F6F1EB]"
                />
              </div>

              <div>
                <label className="block text-[#F6F1EB]/70 mb-1">Descrição</label>
                <textarea
                  rows={3}
                  value={editingService.description}
                  onChange={(e) => setEditingService((current) => current ? { ...current, description: e.target.value } : current)}
                  className="w-full bg-[#12261D] border border-[#2A1910] rounded-xl p-2.5 text-[#F6F1EB] resize-none"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="pop"
                  checked={editingService.popular || false}
                  onChange={(e) => setEditingService((current) => current ? { ...current, popular: e.target.checked } : current)}
                />
                <label htmlFor="pop" className="text-[#F6F1EB]/80">Marcar como "Destaque / Favorito"</label>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-[#2A1910]">
                <button
                  type="button"
                  onClick={() => setShowServiceModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#12261D] text-[#F6F1EB]/70 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-[#C66346] text-white font-bold"
                >
                  Salvar Alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- ADMIN LOGIN MODAL --- */}
      {showAdminModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#183126] border border-[#3B2418] rounded-3xl p-6 sm:p-8 w-full max-w-md space-y-6 shadow-2xl relative">
            <button
              onClick={() => setShowAdminModal(false)}
              className="absolute top-4 right-4 text-[#F6F1EB]/60 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-[#3B2418] border border-[#C66346]/40 text-[#D97656] flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-2xl font-bold text-[#F6F1EB]">
                Área Restrita da Proprietária
              </h3>
              <p className="text-xs text-[#F6F1EB]/70">
                Digite sua senha de acesso para gerenciar a agenda e o salão AFRO ENCANTO.
              </p>
            </div>

            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#F6F1EB] uppercase tracking-wider mb-1">
                  Senha Administrativa
                </label>
                <input
                  type="password"
                  placeholder="Sua senha..."
                  value={adminPasswordInput}
                  onChange={(e) => setAdminPasswordInput(e.target.value)}
                  className="w-full bg-[#12261D] border border-[#2A1910] rounded-xl px-4 py-3 text-[#F6F1EB] focus:border-[#C66346] focus:outline-none text-sm"
                />
              </div>

              <div className="bg-[#12261D] p-3 rounded-xl border border-[#2A1910] text-[11px] text-[#D97656]">
                💡 <strong>Dica de teste:</strong> A senha padrão pré-configurada é <code className="bg-[#3B2418] px-1.5 py-0.5 rounded text-white font-mono">afro2026</code> (você pode alterá-la no painel).
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#C66346] to-[#D97656] text-white font-bold text-sm shadow-xl hover:scale-105 transition-all"
              >
                ENTRAR NO PAINEL
              </button>
            </form>
          </div>
        </div>
      )}

      {/* --- FLOATING WHATSAPP BUTTON --- */}
      <a
        href={`https://wa.me/${config.whatsapp}?text=${encodeURIComponent('Olá, AFRO ENCANTO! Gostaria de informações sobre agendamento de tranças.')}`}
        target="_blank"
        rel="noreferrer"
        className="fixed bottom-6 right-6 z-40 bg-emerald-500 hover:bg-emerald-400 text-white p-4 rounded-full shadow-2xl hover:scale-110 transition-all duration-300 flex items-center justify-center border border-white/20"
        title="Falar no WhatsApp"
      >
        <MessageSquare className="w-6 h-6 fill-white" />
      </a>

      {/* --- FOOTER --- */}
      <footer className="bg-[#0D1B14] border-t border-[#2A1910] py-12 text-[#F6F1EB]/60 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-3">
            <h4 className="font-serif text-xl font-bold text-[#F6F1EB]">AFRO ENCANTO</h4>
            <p className="text-[#F6F1EB]/70">
              Salão especializado em tranças afro com sofisticação, amor e respeito à saúde capilar.
            </p>
            <p className="text-[#D97656] font-semibold">Madureira • Rio de Janeiro / RJ</p>
          </div>

          <div className="space-y-2">
            <h5 className="font-semibold text-[#F6F1EB] uppercase tracking-wider text-[11px]">Navegação</h5>
            <ul className="space-y-1.5">
              <li>
                <button onClick={() => setActiveTab('portfolio')} className="hover:text-[#D97656]">
                  Portfólio & Preços
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    setBookingStep(1);
                    setActiveTab('booking');
                  }}
                  className="hover:text-[#D97656]"
                >
                  Agendar Horário Online
                </button>
              </li>
              <li>
                <button onClick={() => setActiveTab('about')} className="hover:text-[#D97656]">
                  Sobre o Salão
                </button>
              </li>
              <li>
                <button onClick={() => setActiveTab('contact')} className="hover:text-[#D97656]">
                  Localização em Madureira
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <h5 className="font-semibold text-[#F6F1EB] uppercase tracking-wider text-[11px]">Serviços em Destaque</h5>
            <p>• Knotless Box Braids</p>
            <p>• Gypsy Braids Luxo</p>
            <p>• Boho Braids Orgânicas</p>
            <p>• Fulani & Nagô Desenhou</p>
          </div>

          <div className="space-y-3">
            <h5 className="font-semibold text-[#F6F1EB] uppercase tracking-wider text-[11px]">Acesso Restrito</h5>
            <p className="text-[#F6F1EB]/50">
              Área restrita para a proprietária gerenciar agenda e clientes.
            </p>
            <button
              onClick={() => {
                if (isAdminLoggedIn) {
                  setActiveTab('admin');
                } else {
                  setShowAdminModal(true);
                }
              }}
              className="px-4 py-2 rounded-xl bg-[#183126] border border-[#3B2418] hover:border-[#C66346] text-[#F6F1EB] font-medium transition-all flex items-center gap-2"
            >
              <Lock className="w-3.5 h-3.5 text-[#D97656]" />
              Painel Administrativo
            </button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 pt-6 border-t border-[#12261D] text-center text-[#F6F1EB]/40">
          © {new Date().getFullYear()} AFRO ENCANTO — Salão de Tranças Afro. Madureira, Rio de Janeiro/RJ. Todos os direitos reservados.
        </div>
      </footer>
    </div>
  );
}