import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar, CheckCircle2, Clock, MessageCircle, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Booking } from '../types';
import { buildBookingWhatsappMessage } from '../utils/whatsapp';
import { IMG_SALON_SERVICE } from '../data/demoData';

export const ServicesBookingPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const {
    services,
    settings,
    bookedSlots,
    createBooking,
    currentUser,
    userPublic,
    userPrivate,
    openWhatsAppModal,
  } = useStore();

  const initialServiceId = searchParams.get('service') || services[0]?.id || '';
  const [selectedServiceId, setSelectedServiceId] = useState(initialServiceId);

  // Default to tomorrow's date in YYYY-MM-DD
  const tomorrowStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  }, []);

  const [selectedDate, setSelectedDate] = useState(tomorrowStr);
  const [selectedTime, setSelectedTime] = useState('');
  const [customerName, setCustomerName] = useState(
    userPublic?.displayName || currentUser?.displayName || ''
  );
  const [customerEmail, setCustomerEmail] = useState(
    userPrivate?.email || currentUser?.email || ''
  );
  const [customerPhone, setCustomerPhone] = useState(userPrivate?.phone || '');
  const [customerWhatsapp, setCustomerWhatsapp] = useState(userPrivate?.whatsapp || '');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  React.useEffect(() => {
    if (userPublic?.displayName && !customerName) setCustomerName(userPublic.displayName);
    if (userPrivate?.email && !customerEmail) setCustomerEmail(userPrivate.email);
    if (userPrivate?.phone && !customerPhone) setCustomerPhone(userPrivate.phone);
    if (userPrivate?.whatsapp && !customerWhatsapp) setCustomerWhatsapp(userPrivate.whatsapp);
  }, [userPublic, userPrivate]);

  const selectedService =
    services.find((s) => s.id === selectedServiceId) || services[0];

  const isDateBlocked = (settings.blockedDates || []).includes(selectedDate);

  const slotsForService =
    selectedService?.availableSlots && selectedService.availableSlots.length > 0
      ? selectedService.availableSlots
      : settings.defaultTimeSlots;

  const isSlotTaken = (time: string) => {
    const slotId = `slot_${selectedDate}_${time.replace(/[^0-9a-zA-Z]/g, '')}`;
    return bookedSlots.some(
      (s) => s.id === slotId && (s.status === 'BOOKED' || s.status === 'BLOCKED')
    );
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedService || !selectedDate || !selectedTime) return;
    setSubmitting(true);
    try {
      const bkg = await createBooking({
        userId: currentUser?.uid || 'guest',
        customerName,
        customerEmail,
        customerPhone,
        customerWhatsapp: customerWhatsapp || customerPhone,
        serviceId: selectedService.id,
        serviceName: selectedService.name,
        servicePrice: selectedService.price,
        date: selectedDate,
        time: selectedTime,
        notes,
      });
      setConfirmedBooking(bkg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 sm:py-16 space-y-16">
      {/* Hero Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center border-b border-[#E6DCD0] pb-12">
        <div className="lg:col-span-7 space-y-4">
          <span className="text-xs uppercase tracking-[0.2em] text-[#7A5C43]">
            UK Hair &amp; Wig Atelier Appointments
          </span>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#231B16]">
            Book a Specialist Service
          </h1>
          <p className="text-sm sm:text-base text-[#54463C] max-w-2xl leading-relaxed">
            From seamless Swiss HD lace installations and custom hairline plucking to detox spa revamps. Select your service, preferred date, and available time slot below.
          </p>
        </div>
        <div className="lg:col-span-5">
          <div className="aspect-[16/9] bg-[#EFE8DF] border border-[#D5C3B0] overflow-hidden">
            <img
              src={IMG_SALON_SERVICE}
              alt="Juollarshair UK Atelier"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      {confirmedBooking ? (
        <div className="max-w-2xl mx-auto bg-[#F7F2EB] border border-[#231B16] p-8 sm:p-12 space-y-6">
          <div className="flex items-center gap-3 text-[#231B16]">
            <CheckCircle2 className="w-7 h-7 text-[#8B6D52]" />
            <div>
              <span className="text-xs uppercase tracking-widest text-[#7A5C43]">
                Booking Reference: {confirmedBooking.bookingRef}
              </span>
              <h2 className="font-serif text-3xl">
                Your Juollarshair appointment has been requested.
              </h2>
            </div>
          </div>

          <div className="p-5 bg-white border border-[#E6DCD0] space-y-2 text-xs sm:text-sm text-[#54463C]">
            <div className="flex justify-between">
              <span>Service:</span>
              <strong className="text-[#231B16]">{confirmedBooking.serviceName}</strong>
            </div>
            <div className="flex justify-between">
              <span>Date &amp; Time:</span>
              <strong className="font-mono text-[#231B16]">
                {confirmedBooking.date} at {confirmedBooking.time}
              </strong>
            </div>
            <div className="flex justify-between">
              <span>Estimated Fee:</span>
              <strong className="font-mono text-[#231B16]">
                £{(confirmedBooking.servicePrice || 0).toFixed(2)}
              </strong>
            </div>
            <div className="flex justify-between">
              <span>Client:</span>
              <strong className="text-[#231B16]">{confirmedBooking.customerName}</strong>
            </div>
            <div className="flex justify-between">
              <span>Status:</span>
              <strong className="text-[#8B6D52]">{confirmedBooking.status}</strong>
            </div>
          </div>

          <p className="text-xs text-[#7A5C43]">
            Your time slot has been reserved to prevent double booking and recorded in the Juollarshair Admin Calendar. You can also send your booking summary via WhatsApp for immediate confirmation.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() =>
                openWhatsAppModal(
                  `Confirm Booking ${confirmedBooking.bookingRef}`,
                  buildBookingWhatsappMessage(confirmedBooking),
                  confirmedBooking.bookingRef
                )
              }
              className="px-6 py-3.5 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-widest font-semibold flex items-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Send Booking Summary on WhatsApp</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmedBooking(null);
                setSelectedTime('');
              }}
              className="px-6 py-3.5 border border-[#231B16] text-[#231B16] text-xs uppercase tracking-widest font-medium"
            >
              Book Another Appointment
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleConfirmBooking}
          className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start"
        >
          {/* Step 1: Choose Service */}
          <div className="lg:col-span-5 space-y-4">
            <h2 className="font-serif text-2xl text-[#231B16]">
              1. Select Your Service
            </h2>
            <div className="space-y-3">
              {services.map((srv) => {
                const isSelected = srv.id === selectedService?.id;
                return (
                  <button
                    key={srv.id}
                    type="button"
                    onClick={() => {
                      setSelectedServiceId(srv.id);
                      setSelectedTime('');
                    }}
                    className={`w-full text-left p-5 border transition-colors ${
                      isSelected
                        ? 'bg-[#231B16] text-[#FAF7F2] border-[#231B16]'
                        : 'bg-[#F7F2EB] text-[#231B16] border-[#E6DCD0] hover:border-[#231B16]'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-serif text-xl">{srv.name}</span>
                      <span className="font-mono text-sm tabular-nums font-medium">
                        £{srv.price.toFixed(2)}
                      </span>
                    </div>
                    <div
                      className={`flex items-center gap-2 text-xs mt-1 ${
                        isSelected ? 'text-[#D5C3B0]' : 'text-[#7A5C43]'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>{srv.durationMinutes} minutes</span>
                      {srv.isDemo && <span>· Placeholder Service</span>}
                    </div>
                    <p
                      className={`text-xs mt-2 leading-relaxed ${
                        isSelected ? 'text-[#E6DCD0]' : 'text-[#54463C]'
                      }`}
                    >
                      {srv.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2, 3, 4: Date, Time & Customer Details */}
          <div className="lg:col-span-7 bg-[#F7F2EB] border border-[#E6DCD0] p-6 sm:p-10 space-y-8">
            {/* Step 2: Date & Time */}
            <div className="space-y-5">
              <h2 className="font-serif text-2xl text-[#231B16]">
                2. Choose Date &amp; Available Time
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1.5">
                    Preferred Date
                  </label>
                  <div className="relative">
                    <input
                      type="date"
                      required
                      min={tomorrowStr}
                      value={selectedDate}
                      onChange={(e) => {
                        setSelectedDate(e.target.value);
                        setSelectedTime('');
                      }}
                      className="w-full bg-white border border-[#D5C3B0] px-3.5 py-2.5 text-sm text-[#231B16] font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1.5">
                    Selected Slot
                  </label>
                  <div className="px-3.5 py-2.5 bg-white border border-[#D5C3B0] text-sm font-mono text-[#231B16]">
                    {selectedTime ? `${selectedDate} · ${selectedTime}` : 'Select a time below'}
                  </div>
                </div>
              </div>

              {isDateBlocked ? (
                <div className="p-4 bg-[#FFF5F5] border border-[#9E2A2B] text-xs text-[#9E2A2B]">
                  This date has been blocked by the salon. Please choose another date.
                </div>
              ) : (
                <div>
                  <span className="block text-xs uppercase tracking-wider text-[#54463C] mb-2">
                    Available UK Studio Times (Real-time Double-Booking Protection)
                  </span>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                    {slotsForService.map((time) => {
                      const taken = isSlotTaken(time);
                      const active = selectedTime === time;
                      return (
                        <button
                          key={time}
                          type="button"
                          disabled={taken}
                          onClick={() => setSelectedTime(time)}
                          className={`py-2.5 px-3 text-xs font-mono border transition-colors ${
                            taken
                              ? 'bg-[#EFE8DF] text-[#A89684] border-[#E6DCD0] line-through cursor-not-allowed'
                              : active
                              ? 'bg-[#231B16] text-[#FAF7F2] border-[#231B16]'
                              : 'bg-white text-[#231B16] border-[#D5C3B0] hover:border-[#231B16]'
                          }`}
                        >
                          {time} {taken ? '(Booked)' : ''}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Step 3: Client Details */}
            <div className="space-y-4 pt-6 border-t border-[#E6DCD0]">
              <h2 className="font-serif text-2xl text-[#231B16]">
                3. Your Contact Information
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Amara Okafor"
                    className="w-full bg-white border border-[#D5C3B0] px-3.5 py-2.5 text-sm text-[#231B16]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="client@example.co.uk"
                    className="w-full bg-white border border-[#D5C3B0] px-3.5 py-2.5 text-sm text-[#231B16]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1">
                    UK Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+44 7..."
                    className="w-full bg-white border border-[#D5C3B0] px-3.5 py-2.5 text-sm text-[#231B16]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1">
                    WhatsApp Number (if different)
                  </label>
                  <input
                    type="tel"
                    value={customerWhatsapp}
                    onChange={(e) => setCustomerWhatsapp(e.target.value)}
                    placeholder="+44 7..."
                    className="w-full bg-white border border-[#D5C3B0] px-3.5 py-2.5 text-sm text-[#231B16]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#54463C] mb-1">
                  Appointment Notes / Hair Specifications
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Let us know your cap size, whether you are bringing a unit for drop-off, or any styling requests..."
                  className="w-full bg-white border border-[#D5C3B0] p-3.5 text-sm text-[#231B16]"
                />
              </div>
            </div>

            {/* Step 4: Review & Submit */}
            <div className="pt-6 border-t border-[#E6DCD0] space-y-4">
              <div className="p-4 bg-white border border-[#D5C3B0] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="text-xs text-[#7A5C43] block">Appointment Summary</span>
                  <span className="font-serif text-xl text-[#231B16]">
                    {selectedService?.name} · {selectedDate}{' '}
                    {selectedTime ? `at ${selectedTime}` : ''}
                  </span>
                </div>
                <span className="font-mono text-xl tabular-nums font-medium text-[#231B16]">
                  £{(selectedService?.price || 0).toFixed(2)}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="submit"
                  disabled={!selectedTime || isDateBlocked || submitting}
                  className="flex-1 py-4 px-6 bg-[#231B16] text-[#FAF7F2] text-xs uppercase tracking-[0.2em] font-semibold hover:bg-[#3A2E25] disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Calendar className="w-4 h-4" />
                  <span>
                    {submitting ? 'Confirming Slot...' : 'Confirm Appointment Request'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    openWhatsAppModal(
                      `Enquire About ${selectedService?.name}`,
                      `Hi Juollarshair, I'd like to enquire about booking ${selectedService?.name} (£${selectedService?.price.toFixed(2)}) on ${selectedDate} ${selectedTime ? `at ${selectedTime}` : ''}.`,
                      'Service Booking Inquiry'
                    )
                  }
                  className="py-4 px-6 border border-[#231B16] text-[#231B16] text-xs uppercase tracking-widest font-medium hover:bg-[#EFE8DF] flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Book via WhatsApp</span>
                </button>
              </div>

              <p className="text-xs text-[#7A5C43] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#8B6D52]" />
                <span>
                  Instant double-booking protection. Your slot is reserved immediately upon confirmation.
                </span>
              </p>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};
