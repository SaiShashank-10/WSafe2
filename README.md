
# 🛡️ Aura Safe - Next Gen Personal Safety Intelligence

![Aura Safe Banner](https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1200&q=80) 
> *A concept banner representing modern digital safety.*

**Aura Safe** is a premium, AI-powered personal safety web application designed to provide real-time protection, community intelligence, and emergency response features. Built with modern web technologies, it features a "Cyber-Slate" aesthetic with dynamic live feeds, accurate environmental monitoring, and Guardian connectivity.

---

## ✨ Key Features

### 📡 Live Safety Pulse
- **Real-Time Environmental Data**: Live integration with **OpenMeteo API** to display accurate temperature, wind, and visibility conditions.
- **AI-Powered Analysis**: Uses **Google Gemini** (or robust heuristic fallbacks) to analyze safety risks based on time, weather, and locaion.
- **Dynamic Feed**: A scrolling "Time-to-Time" ticker providing updates on lighting, traffic flow, and community reports.

### 🛡️ Guardian Circle
- **Role-Based Access**: Specialized dashboards for **Users** (Protege) and **Guardians**.
- **Live Tracking**: Guardians can see the user's location, status (Safe/Moving/Caution), and battery level in real-time.
- **Remote Siren**: Guardians can remotely trigger a loud siren on the user's device in emergencies.

### 🚀 Advanced Safety Tools
- **Route Intelligence**: AI-driven analysis of travel routes for safety risks (crime, lighting, weather).
- **Walk With Me**: An AI companion mode that monitors your journey and keeps you company.
- **Fake Call**: Realistic simulated incoming call to help exit uncomfortable situations.
- **Check-In Timer**: Set safety timers that automatically alert Guardians if not cancelled.
- **Discreet Mode**: Blackout screen option for covert usage in dangerous situations.

---

## 🛠️ Technology Stack

- **Frontend Framework**: [React 19](https://react.dev/)
- **Build Tool**: [Vite](https://vitejs.dev/)
- **Styling**: [Tailwind CSS v3](https://tailwindcss.com/) (Custom "Cyber-Slate" Theme)
- **Maps**: [Leaflet](https://leafletjs.com/)
- **AI & Intelligence**: 
  - [Google Gemini API](https://ai.google.dev/) (Semantic Analysis)
  - [OpenMeteo API](https://open-meteo.com/) (Live Weather)
- **Icons**: [Lucide React](https://lucide.dev/)

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- npm

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/aura-safe.git
   cd aura-safe
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Configure Environment**
   Create a `.env.local` file in the root directory:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```
   *Note: The app includes a robust fallback mode if no API key is provided, simulating AI responses for demo purposes.*

4. **Run Locally**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` (or the port shown in your terminal).

---

## 📸 Screenshots

| Dashboard | Live Safety Pulse |
|:---:|:---:|
| <img src="https://via.placeholder.com/400x200?text=Dashboard+UI" alt="Dashboard" /> | <img src="https://via.placeholder.com/400x200?text=Live+Safety+Pulse" alt="Safety Pulse" /> |

| Route Intelligence | Guardian Mode |
|:---:|:---:|
| <img src="https://via.placeholder.com/400x200?text=Route+Intel" alt="Route Intelligence" /> | <img src="https://via.placeholder.com/400x200?text=Guardian+View" alt="Guardian Mode" /> |

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

---

<center>
  <p>Built with ❤️ for a Safer World.</p>
</center>
