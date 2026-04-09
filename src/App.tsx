import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldCheck, Lock, Shield, RefreshCcw, Star, CheckCircle2, QrCode, Zap, X, Copy, Check } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

export default function App() {
  const [timeLeft, setTimeLeft] = useState(600); // 10 minutes
  const [pixTimeLeft, setPixTimeLeft] = useState(900); // 15 minutes for PIX
  const [showExitPopup, setShowExitPopup] = useState(false);
  const [isDiscounted, setIsDiscounted] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    document: ''
  });
  const [pixData, setPixData] = useState<{ pixCode: string; transactionId: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [generatingPix, setGeneratingPix] = useState(false);
  const [copied, setCopied] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<'PENDING' | 'COMPLETED'>('PENDING');

  const originalPrice = 21.63;
  const discountedPrice = 10.81;
  const currentPrice = isDiscounted ? discountedPrice : originalPrice;
  const currentPriceCents = Math.round(currentPrice * 100);

  useEffect(() => {
    if (timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft]);

  useEffect(() => {
    if (!pixData || pixTimeLeft <= 0) return;
    const timer = setInterval(() => {
      setPixTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [pixData, pixTimeLeft]);

  // Exit Intent Detection
  useEffect(() => {
    const handleMouseLeave = (e: MouseEvent) => {
      if (e.clientY <= 0) {
        setShowExitPopup(true);
      }
    };
    document.addEventListener('mouseleave', handleMouseLeave);
    return () => document.removeEventListener('mouseleave', handleMouseLeave);
  }, []);

  // PIX Polling
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (pixData && paymentStatus === 'PENDING') {
      interval = setInterval(async () => {
        try {
          const res = await fetch(`/api/pix/status?transactionId=${pixData.transactionId}`);
          const data = await res.json();
          if (data.status === 'COMPLETED') {
            setPaymentStatus('COMPLETED');
            clearInterval(interval);
          }
        } catch (error) {
          console.error("Erro ao verificar status:", error);
        }
      }, 5000);
    }
    return () => clearInterval(interval);
  }, [pixData, paymentStatus]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return {
      mins: mins.toString().padStart(2, '0'),
      secs: secs.toString().padStart(2, '0'),
    };
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const generatePix = async () => {
    if (!formData.name || !formData.email || !formData.phone || !formData.document) {
      alert("Por favor, preencha todos os campos.");
      return;
    }

    setGeneratingPix(true);
    try {
      const utm = window.location.search.replace(/^\?/, "");
      const res = await fetch('/api/pix/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: currentPriceCents,
          customer: {
            name: formData.name,
            email: formData.email,
            phone: formData.phone.replace(/\D/g, ''),
            document: formData.document.replace(/\D/g, '')
          },
          item: {
            title: "Seguro Prestamista - Liberação",
            price: currentPriceCents,
            quantity: 1
          },
          utm
        })
      });

      const contentType = res.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        const text = await res.text();
        console.error("Resposta não é JSON:", text);
        throw new Error(`O servidor retornou uma resposta inválida (Status: ${res.status}). Verifique se as variáveis de ambiente foram configuradas na Vercel.`);
      }

      const data = await res.json();
      if (res.ok && data.pixCode) {
        // Simulate loading screen from video
        setLoading(true);
        setTimeout(() => {
          setLoading(false);
          setPixData({ pixCode: data.pixCode, transactionId: data.transactionId });
          setPixTimeLeft(900);
        }, 2000);
      } else {
        alert(data.error || "Erro ao gerar PIX. Verifique os dados e tente novamente.");
      }
    } catch (error: any) {
      console.error("Erro:", error);
      alert(error.message || "Erro de conexão com o servidor. Verifique sua internet ou tente novamente mais tarde.");
    } finally {
      setGeneratingPix(false);
    }
  };

  const copyPix = () => {
    if (pixData) {
      navigator.clipboard.writeText(pixData.pixCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const { mins, secs } = formatTime(timeLeft);

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-900 pb-12">
      {/* Header Countdown */}
      <div className="bg-[#f2a93b] py-3 px-4 flex justify-center items-center gap-4 sticky top-0 z-50 shadow-sm">
        <span className="font-bold text-sm sm:text-base tracking-tight">OFERTA EXPIRA EM:</span>
        <div className="flex items-center gap-2">
          <div className="bg-[#d98c2b] text-black font-bold px-2 py-1 rounded text-lg min-w-[36px] text-center shadow-inner">
            {mins}
          </div>
          <span className="font-bold text-lg">:</span>
          <div className="bg-[#d98c2b] text-black font-bold px-2 py-1 rounded text-lg min-w-[36px] text-center shadow-inner">
            {secs}
          </div>
        </div>
      </div>

      <main className="max-w-lg mx-auto px-4 mt-6 space-y-6">
        {/* Alert Box */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-[#f2a93b] rounded-xl p-5 text-center text-white shadow-md"
        >
          <p className="font-bold text-sm leading-relaxed">
            O valor do seu empréstimo está reservado. Finalize o seguro para receber! 
            <span className="italic font-normal block mt-1">
              Desistência gera multa de R$226,39 vinculada ao seu CPF, conforme os (Termos de Uso).
            </span>
          </p>
        </motion.div>

        {/* Product Header */}
        <div className="flex items-center justify-between bg-white p-4 rounded-xl shadow-sm border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 flex items-center justify-center">
              <img 
                src="https://upload.wikimedia.org/wikipedia/commons/thumb/1/1a/Allianz_logo.svg/2560px-Allianz_logo.svg.png" 
                alt="Allianz" 
                className="w-full h-auto"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <h2 className="font-bold text-gray-800">Liberação</h2>
              <p className="text-xs text-gray-500">Seguro Prestamista</p>
            </div>
          </div>
          <div className="text-right">
            <span className="font-bold text-xl text-gray-900">R$ 21,63</span>
          </div>
        </div>

        {/* Form Section: Dados Pessoais */}
        <section className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 space-y-5">
          <div>
            <h3 className="font-bold text-lg">Dados Pessoais</h3>
            <p className="text-sm text-gray-500">Preencha seus dados para finalizar a compra</p>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-gray-700">Nome completo</label>
              <input 
                type="text" 
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="Seu nome completo"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-gray-700">Email</label>
              <input 
                type="email" 
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="seu@email.com"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-gray-700">Telefone</label>
              <input 
                type="text" 
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                placeholder="(00) 00000-0000"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-gray-700">CPF</label>
              <input 
                type="text" 
                name="document"
                value={formData.document}
                onChange={handleInputChange}
                placeholder="000.000.000-00"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all"
              />
            </div>
          </div>
        </section>

        {/* Payment Section */}
        <section className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 space-y-6">
          <div>
            <h3 className="font-bold text-lg">Pagamento</h3>
            <p className="text-sm text-gray-500">Escolha como você deseja pagar</p>
          </div>

          <div className="flex justify-center">
            <div className="border-2 border-amber-500 bg-amber-50/50 rounded-xl p-4 w-32 flex flex-col items-center gap-2 cursor-pointer transition-colors">
              <QrCode className="w-8 h-8 text-gray-800" />
              <span className="font-bold text-xs uppercase tracking-wider">PIX</span>
            </div>
          </div>

          <div className="bg-green-50 border border-green-100 rounded-xl p-4 flex gap-3 items-start">
            <div className="bg-green-100 p-2 rounded-full">
              <Zap className="w-4 h-4 text-green-600 fill-green-600" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-green-800">Pagamento instantâneo via PIX</h4>
              <p className="text-xs text-green-700 mt-0.5 leading-relaxed">
                O QR Code será gerado após confirmar. Aprovação imediata!
              </p>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-gray-100">
            <div className="flex justify-between text-sm text-gray-500">
              <span>Subtotal</span>
              <span className={`font-bold text-gray-800 ${isDiscounted ? 'line-through opacity-50' : ''}`}>R$ 21,63</span>
            </div>
            {isDiscounted && (
              <div className="flex justify-between text-sm text-green-600 font-bold">
                <span>Desconto (50%)</span>
                <span>- R$ 10,82</span>
              </div>
            )}
            <div className="flex justify-between items-center">
              <span className="font-bold text-lg">Total</span>
              <span className="font-bold text-xl text-amber-600">R$ {currentPrice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
            </div>
          </div>

          <button 
            onClick={generatePix}
            disabled={generatingPix}
            className="w-full bg-[#22c55e] hover:bg-[#16a34a] text-white font-black py-4 rounded-xl text-lg shadow-lg shadow-green-500/20 transition-all active:scale-[0.98] uppercase tracking-wide disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {generatingPix ? 'PROCESSANDO...' : 'GERAR PIX'}
          </button>

          <div className="grid grid-cols-2 gap-y-3 pt-2">
            <div className="flex items-center gap-2 text-[10px] sm:text-xs text-gray-500">
              <ShieldCheck className="w-4 h-4 text-green-500" />
              <span>Compra segura</span>
            </div>
            <div className="flex items-center gap-2 text-[10px] sm:text-xs text-gray-500">
              <Lock className="w-4 h-4 text-green-500" />
              <span>Dados criptografados</span>
            </div>
            <div className="flex items-center gap-2 text-[10px] sm:text-xs text-gray-500">
              <Shield className="w-4 h-4 text-green-500" />
              <span>Privacidade protegida</span>
            </div>
            <div className="flex items-center gap-2 text-[10px] sm:text-xs text-gray-500">
              <RefreshCcw className="w-4 h-4 text-green-500" />
              <span>Garantia de 7 dias</span>
            </div>
          </div>
        </section>

        {/* Testimonials Section */}
        <section className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 space-y-8">
          <h3 className="font-bold text-lg">O que nossos clientes dizem</h3>

          <div className="space-y-8">
            {/* Reclame Aqui */}
            <div className="flex gap-4 items-start">
              <div className="w-12 h-12 rounded-full overflow-hidden flex-shrink-0 border border-gray-100">
                <img src="https://logodownload.org/wp-content/uploads/2017/11/reclame-aqui-logo.png" alt="Reclame Aqui" className="w-full h-full object-contain p-1" referrerPolicy="no-referrer" />
              </div>
              <div>
                <div className="flex items-center gap-1 mb-1">
                  <span className="font-bold text-sm">Reclame Aqui</span>
                  <div className="flex gap-0.5 ml-2">
                    {[...Array(5)].map((_, i) => <Star key={i} className="w-3 h-3 fill-amber-400 text-amber-400" />)}
                  </div>
                </div>
                <p className="text-sm text-gray-500 italic">""21.984 avaliações positivas""</p>
              </div>
            </div>

            {/* Pedro */}
            <div className="flex gap-4 items-start">
              <div className="w-12 h-12 rounded-full overflow-hidden flex-shrink-0 bg-gray-200">
                <img src="https://picsum.photos/seed/pedro/100/100" alt="Pedro" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-sm">Pedro Vasconcelos | Campo Alegre - Alagoas</span>
                  <div className="flex gap-0.5">
                    {[...Array(5)].map((_, i) => <Star key={i} className="w-3 h-3 fill-amber-400 text-amber-400" />)}
                  </div>
                </div>
                <p className="text-sm text-gray-500 leading-relaxed italic">
                  ""Fiz a simulação, liberou R$ 3.600. Paguei o seguro e em cerca de 1h o pix já tinha caído na conta. Muito obrigada mesmo ajudo muito no tratamento da minha filha.""
                </p>
              </div>
            </div>

            {/* Dorival */}
            <div className="flex gap-4 items-start">
              <div className="w-12 h-12 rounded-full overflow-hidden flex-shrink-0 bg-gray-200">
                <img src="https://picsum.photos/seed/dorival/100/100" alt="Dorival" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-sm">Dorival Rocha Silva | Petrolina - Pernambuco</span>
                  <div className="flex gap-0.5">
                    {[...Array(5)].map((_, i) => <Star key={i} className="w-3 h-3 fill-amber-400 text-amber-400" />)}
                  </div>
                </div>
                <p className="text-sm text-gray-500 leading-relaxed italic">
                  ""Minha esposa pagou por volta das 2h da manhã. Ela estava de folga e, em menos de cinco minutos, me acordou toda empolgada dizendo que o empréstimo tinha saído pra gente montar nossa barraquinha na feira. Fiquei até sem acreditar. Valeu demais!""
                </p>
              </div>
            </div>

            {/* Queila */}
            <div className="flex gap-4 items-start">
              <div className="w-12 h-12 rounded-full overflow-hidden flex-shrink-0 bg-gray-200">
                <img src="https://picsum.photos/seed/queila/100/100" alt="Queila" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-sm">Queila Chiapetti | Rio de Janeiro</span>
                  <div className="flex gap-0.5">
                    {[...Array(5)].map((_, i) => <Star key={i} className="w-3 h-3 fill-amber-400 text-amber-400" />)}
                  </div>
                </div>
                <p className="text-sm text-gray-500 leading-relaxed italic">
                  ""Eu alugava moto pra rodar em app e ainda tô meio sem acreditar... me liberou 12 mil 🥳 🙏 agora vou conseguir comprar minha própria moto. Mudou tudo pra mim. Valeu demaiss""
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="text-center space-y-6 pt-4">
          <div className="space-y-3">
            <p className="text-[10px] text-gray-400 uppercase tracking-widest font-bold">Formas de pagamento</p>
            <div className="flex justify-center">
              <div className="bg-white p-2 rounded-lg shadow-sm border border-gray-100 w-12 h-12 flex items-center justify-center">
                <img src="https://logopng.com.br/logos/pix-106.png" alt="Pix" className="w-8 h-8 object-contain" referrerPolicy="no-referrer" />
              </div>
            </div>
          </div>
          
          <div className="flex items-center justify-center gap-2 text-xs text-green-600 font-medium">
            <CheckCircle2 className="w-4 h-4" />
            <span>Ambiente seguro • Dados criptografados</span>
          </div>
        </footer>
      </main>

      {/* Exit Intent Popup */}
      <AnimatePresence>
        {showExitPopup && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl p-8 max-w-sm w-full text-center relative shadow-2xl"
            >
              <button 
                onClick={() => setShowExitPopup(false)}
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
              
              <div className="text-4xl mb-4">🥺</div>
              <h2 className="text-2xl font-bold mb-2">Já vai embora?</h2>
              <p className="text-gray-500 mb-8 leading-relaxed">
                Não perca essa oportunidade! Conclua sua compra agora e garanta seu acesso.
              </p>
              
              <button 
                onClick={() => {
                  setIsDiscounted(true);
                  setShowExitPopup(false);
                }}
                className="w-full bg-[#22c55e] hover:bg-[#16a34a] text-white font-bold py-4 rounded-2xl text-lg mb-4 shadow-lg shadow-green-500/20 transition-all"
              >
                Quero meu desconto!
              </button>
              
              <button 
                onClick={() => setShowExitPopup(false)}
                className="text-gray-400 font-medium hover:text-gray-600"
              >
                Não, obrigado
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Loading Overlay */}
      <AnimatePresence>
        {loading && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] flex flex-col items-center justify-center bg-white"
          >
            <div className="w-16 h-16 border-4 border-gray-200 border-t-amber-500 rounded-full animate-spin mb-4"></div>
            <p className="text-xl font-medium text-gray-600">Carregando...</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PIX Modal / Screen */}
      <AnimatePresence>
        {pixData && (
          <motion.div 
            initial={{ opacity: 0, x: '100%' }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: '100%' }}
            className="fixed inset-0 z-[100] bg-gray-50 overflow-y-auto"
          >
            <div className="max-w-lg mx-auto min-h-screen bg-white shadow-xl flex flex-col">
              <div className="p-4 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white z-10">
                <button onClick={() => setPixData(null)} className="p-2 -ml-2 text-gray-400 hover:text-gray-600">
                  <X className="w-6 h-6" />
                </button>
                <h2 className="font-bold text-lg">Pagamento</h2>
                <div className="w-10"></div>
              </div>

              <div className="p-6 space-y-8 flex-1">
                {paymentStatus === 'COMPLETED' ? (
                  <motion.div 
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="py-12 flex flex-col items-center gap-4 text-center"
                  >
                    <div className="bg-green-100 p-6 rounded-full">
                      <CheckCircle2 className="w-20 h-20 text-green-600" />
                    </div>
                    <h3 className="text-3xl font-bold text-green-600">Pagamento Confirmado!</h3>
                    <p className="text-gray-500 text-lg">Seu seguro foi liberado com sucesso.</p>
                  </motion.div>
                ) : (
                  <>
                    <div className="text-center space-y-3">
                      <h2 className="text-2xl font-black text-gray-900 leading-tight">
                        Falta pouco! Para finalizar a compra, efetue o pagamento com PIX!
                      </h2>
                      <p className="text-gray-500 text-sm">
                        Escaneie o QR Code ou copie o código para pagar
                      </p>
                    </div>

                    <div className="flex items-center justify-center gap-2 text-xs text-gray-500 font-bold bg-gray-100 py-2 px-4 rounded-full w-fit mx-auto">
                      <RefreshCcw className="w-3 h-3" />
                      Código válido por {formatTime(pixTimeLeft).mins}:{formatTime(pixTimeLeft).secs}
                    </div>

                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Código PIX (copia e cola)</label>
                        <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 break-all text-xs font-mono text-gray-600 leading-relaxed">
                          {pixData.pixCode}
                        </div>
                      </div>

                      <button 
                        onClick={copyPix}
                        className="w-full bg-[#22c55e] hover:bg-[#16a34a] text-white font-black py-4 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-green-500/20 transition-all active:scale-[0.98]"
                      >
                        {copied ? <Check className="w-6 h-6" /> : <Copy className="w-6 h-6" />}
                        {copied ? 'COPIADO!' : 'COPIAR CÓDIGO'}
                      </button>
                    </div>

                    <div className="text-center py-4 border-y border-gray-50 space-y-1">
                      <p className="text-sm text-gray-500">Valor a ser pago:</p>
                      <p className="text-2xl font-black text-amber-600">R$ {currentPrice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                    </div>

                    <div className="flex items-center justify-center gap-3 text-sm text-gray-500 font-medium">
                      <RefreshCcw className="w-4 h-4 animate-spin text-amber-500" />
                      <span>Aguardando confirmação do pagamento...</span>
                    </div>

                    <div className="space-y-4 bg-gray-50 p-6 rounded-2xl border border-gray-100">
                      <h4 className="font-bold text-gray-900">Como pagar:</h4>
                      <ol className="space-y-3 text-sm text-gray-600">
                        <li className="flex gap-3">
                          <span className="font-bold text-amber-500">1.</span>
                          <span>Abra o app do seu banco</span>
                        </li>
                        <li className="flex gap-3">
                          <span className="font-bold text-amber-500">2.</span>
                          <span>Escolha pagar com PIX</span>
                        </li>
                        <li className="flex gap-3">
                          <span className="font-bold text-amber-500">3.</span>
                          <span>Escaneie o QR Code ou cole o código</span>
                        </li>
                        <li className="flex gap-3">
                          <span className="font-bold text-amber-500">4.</span>
                          <span>Confirme o pagamento</span>
                        </li>
                      </ol>
                    </div>

                    <div className="space-y-4 pt-4">
                      <div className="space-y-2">
                        <h4 className="font-bold text-gray-900">Enviar Comprovante</h4>
                        <p className="text-xs text-gray-500">Envie o comprovante de pagamento para aprovação mais rápida.</p>
                      </div>
                      <label className="w-full border-2 border-dashed border-gray-200 rounded-2xl p-8 flex flex-col items-center justify-center gap-3 cursor-pointer hover:border-amber-500 hover:bg-amber-50 transition-all group">
                        <div className="bg-gray-100 p-3 rounded-full group-hover:bg-amber-100 transition-all">
                          <RefreshCcw className="w-6 h-6 text-gray-400 group-hover:text-amber-500" />
                        </div>
                        <span className="font-bold text-gray-500 group-hover:text-amber-600">Escolher arquivo</span>
                        <span className="text-[10px] text-gray-400">.JPG, .PNG, .WEBP ou PDF • Máx. 5MB</span>
                        <input type="file" className="hidden" />
                      </label>
                    </div>
                  </>
                )}
              </div>

              <div className="p-6 border-t border-gray-50 bg-gray-50/50 flex items-center justify-center gap-2 text-xs text-green-600 font-medium">
                <CheckCircle2 className="w-4 h-4" />
                <span>Ambiente seguro • Dados criptografados</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
