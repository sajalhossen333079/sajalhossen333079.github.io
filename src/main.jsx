import React, { useEffect, useMemo, useRef, useState } from "react";  
import { createRoot } from "react-dom/client";
import {
  addDoc, collection, deleteDoc, doc, getDoc, getDocs, onSnapshot,
  orderBy, query, serverTimestamp, setDoc, updateDoc
} from "firebase/firestore";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { getMessaging, getToken, isSupported, onMessage } from "firebase/messaging";
import {
  Activity, ArrowUpRight, Bell, CheckCircle2, ChevronDown, ChevronRight,
  CircleHelp, Clock3, ExternalLink, Gamepad2, Gift, Globe2, Instagram,
LayoutDashboard, ListChecks, LogIn, Mail, Megaphone, Menu, MessageCircle, Plus,
  Send, Settings, ShieldCheck, Sparkles, Star, Swords, Trash2, Trophy,
  Users, X, Youtube, Zap
} from "lucide-react";
import { app, auth, db, firebaseReady } from "./firebase";
import "./style.css";

const DISCORD_URL = "https://discord.gg/EUERXnQb3N";
const YOUTUBE_URL = "https://www.youtube.com/@antorrift";
const BUSINESS_EMAIL = "antorrift@gmail.com";
const DOWNLOAD_URL = import.meta.env.VITE_DOWNLOAD_URL || "";
const FIREBASE_VAPID_KEY = (import.meta.env.VITE_FIREBASE_VAPID_KEY || "").trim();
const OWNER_UID = "iG90zkJYecMxn6TznMcsmWEo0gB2";
const LEADERSHIP_POSITIONS = ["Founder", "Co-Founder", "Higher Admin", "Admin"];
const STAFF_PERMISSIONS = [
  ["manageAnnouncements", "Manage Announcements"],
  ["viewApplications", "View Applications"],
  ["manageApplications", "Manage Applications"],
  ["manageGiveaways", "Manage Giveaways"],
  ["manageGames", "Manage Games"],
  ["manageUpdates", "Manage Updates"],
  ["manageLeadership", "Manage Leadership Profiles"],
  ["viewContactMessages", "View Contact Messages"],
  ["manageContactMessages", "Manage Contact Messages"]
];

const starterGames = [
  { name:"Grand Bangla RP", genre:"GTA V Roleplay", type:"Roleplay", icon:"🚔", url:"https://discord.gg/EUERXnQb3N", application:true, featured:true, description:"Join the Grand Bangla City roleplay community." },
  { name:"Grand Theft Auto V", genre:"Open World", type:"PC", icon:"🚘", url:"https://www.rockstargames.com/gta-v", application:false, featured:true, description:"Open-world adventures and roleplay." },
  { name:"Roblox", genre:"Online Platform", type:"Online", icon:"🧱", url:"https://www.roblox.com", application:true, featured:true, description:"Explore community games and experiences." },
  { name:"eFootball", genre:"Football", type:"Online", icon:"⚽", url:"https://www.konami.com/efootball", application:true, featured:true, description:"Football matches and online competition." },
  { name:"Palworld", genre:"Survival • Multiplayer", type:"Online", icon:"🌍", url:"https://store.steampowered.com/app/1623730/Palworld/", application:true, featured:false, description:"Survive, build and explore with friends." },
  { name:"Free Fire", genre:"Battle Royale", type:"Online", icon:"🎯", url:"https://ff.garena.com", application:true, featured:false, description:"Fast-paced battle royale matches." },
  { name:"Minecraft", genre:"Sandbox • Survival", type:"PC", icon:"⛏️", url:"https://www.minecraft.net", application:false, featured:false, description:"Build, explore and create." },
  { name:"Schedule I", genre:"Simulation", type:"PC", icon:"🧪", url:"https://store.steampowered.com", application:false, featured:false, description:"A simulation game from the current library." },
  { name:"Motel Manager", genre:"Management", type:"PC", icon:"🏨", url:"https://store.steampowered.com", application:false, featured:false, description:"Build and manage your motel." },
  { name:"Cemetery Simulator", genre:"Simulation", type:"PC", icon:"🪦", url:"https://store.steampowered.com", application:false, featured:false, description:"A simulator from the gaming collection." },
  { name:"Green Hell", genre:"Survival", type:"PC", icon:"🌿", url:"https://store.steampowered.com/app/815370/Green_Hell/", application:false, featured:false, description:"Survive in a challenging jungle." },
  { name:"Money Simulator", genre:"Simulation", type:"PC", icon:"💰", url:"https://store.steampowered.com", application:false, featured:false, description:"A simulator from the installed games list." },
  { name:"Mechabellum", genre:"Strategy", type:"PC", icon:"🤖", url:"https://store.steampowered.com", application:false, featured:false, description:"Strategy and tactical battles." },
  { name:"School Teaching Simulator", genre:"Simulation", type:"PC", icon:"🏫", url:"https://store.steampowered.com", application:false, featured:false, description:"A school-themed simulation game." }
];

const starterGiveaways = [];
const starterNews = [
  { title:"Welcome to the ANTOR RIFT universe", body:"Your central hub for gaming, live streams, community applications, giveaways and entertainment.", date:"Latest update" }
];
const starterSettings = {
  interviewUrl: DISCORD_URL,
  liveYoutube: YOUTUBE_URL,
  liveFacebook: "",
  liveTwitch: "",
  heroTagline: "PLAY • FIGHT • DOMINATE",
  applicationEmail: BUSINESS_EMAIL
};

const defaultMaintenance = {
  enabled: false,
  message: "We're upgrading the ANTOR RIFT experience. Please come back soon!",
  expectedTime: "We'll be back soon."
};

async function sendEmailJs(serviceId, templateId, templateParams, publicKey) {
  const response = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      service_id: serviceId,
      template_id: templateId,
      user_id: publicKey,
      template_params: templateParams
    })
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || `EmailJS request failed (${response.status})`);
  }
}



function App() {
  const [section, setSection] = useState("home");
  // In-app PWA update state: keep the installed ANTOR RIFT app on the same identity.
  const [pwaUpdateAvailable, setPwaUpdateAvailable] = useState(false);
  const [pwaUpdating, setPwaUpdating] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const updateRegistrationRef = useRef(null);
  const updateApplyingRef = useRef(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [games, setGames] = useState(starterGames);
  const [giveaways, setGiveaways] = useState([]);
  const [news, setNews] = useState(starterNews);
  const [settings, setSettings] = useState(starterSettings);
  const [maintenance, setMaintenance] = useState(defaultMaintenance);
  const [editMaintenance, setEditMaintenance] = useState(defaultMaintenance);
  const [maintenanceLoaded, setMaintenanceLoaded] = useState(!firebaseReady);
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminRecord, setAdminRecord] = useState(null);
  const [adminMembers, setAdminMembers] = useState([]);
  const [leadership, setLeadership] = useState([]);
  const [memberForm, setMemberForm] = useState({name:"Sajal Hossen Antor", position:"Founder", description:"Creator of ANTOR RIFT Gaming Universe.", rating:5, photoUrl:"/images/antor-profile.jpg", socialUrl:"", active:true});
  const [staffForm, setStaffForm] = useState({uid:"", name:"", position:"Admin", permissions:[], enabled:true});
  const [login, setLogin] = useState({email:"", password:""});
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [application, setApplication] = useState({name:"", email:"", game:"Grand Bangla RP", discord:"", message:""});
  const [applications, setApplications] = useState([]);
  const [giveawayEntries, setGiveawayEntries] = useState([]);
  const [contactMessages, setContactMessages] = useState([]);
  const [activeGiveaway, setActiveGiveaway] = useState("");
  const [entry, setEntry] = useState({name:"", email:"", discord:""});
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);
  const [adminTab, setAdminTab] = useState("overview");
  const [newGame, setNewGame] = useState({name:"",genre:"",type:"Online",icon:"🎮",url:"",description:"",application:false});
  const [newPost, setNewPost] = useState({title:"",description:"",prize:""});
  const [musicTracks, setMusicTracks] = useState([]);
const [musicForm, setMusicForm] = useState({
  title: "",
  artist: "",
  audioUrl: ""
});
  const [editSettings, setEditSettings] = useState(starterSettings);
  const [filter, setFilter] = useState("All");
  useEffect(() => {
  if (!firebaseReady) return;

  return onSnapshot(
    collection(db, "musicTracks"),
    snap => {
      setMusicTracks(
        snap.docs.map(d => ({ id: d.id, ...d.data() }))
      );
    },
    err => setNotice("Music: " + err.message)
  );
}, []);
const [contactMessage, setContactMessage] = useState({
  name: "",
  email: "",
  subject: "",
  message: ""
});
  const quiz = [
    {q:"Which game is known for block-building and crafting?", a:["Minecraft","eFootball","Green Hell"], correct:0},
    {q:"Which game is a football game?", a:["Palworld","eFootball","Roblox"], correct:1},
    {q:"Which platform lets players create and play community experiences?", a:["Roblox","Cemetery Simulator","GTA V"], correct:0},
    {q:"What does RP mean in GTA roleplay?", a:["Rapid Play","Roleplay","Random Points"], correct:1},
    {q:"Which game is set around survival and creatures called Pals?", a:["Palworld","Motel Manager","eFootball"], correct:0}
  ];


  // Detect new Netlify builds and offer an in-app update to already-installed PWAs.
  useEffect(() => {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return undefined;

    let active = true;
    let registration = null;
    let pollId = null;

    const announceWaitingWorker = () => {
      if (active && registration?.waiting && navigator.serviceWorker.controller) {
        setPwaUpdateAvailable(true);
      }
    };

    const checkLiveBuild = async () => {
      try {
        const response = await fetch(`/version.json?check=${Date.now()}`, { cache: "no-store" });
        if (!response.ok) return;
        const liveBuild = await response.json();
        if (active && liveBuild?.version && liveBuild.version !== __APP_BUILD_ID__) {
          setPwaUpdateAvailable(true);
        }
      } catch {
        // Ignore temporary network errors; the website remains usable.
      }
    };

    const handleUpdateFound = () => {
      const worker = registration?.installing;
      if (!worker) return;
      worker.addEventListener("statechange", () => {
        if (worker.state === "installed") announceWaitingWorker();
      });
    };

    const handleControllerChange = () => {
      if (updateApplyingRef.current) window.location.reload();
    };

    const checkAgain = () => {
      checkLiveBuild();
      registration?.update().catch(() => {});
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") checkAgain();
    };

    navigator.serviceWorker.addEventListener("controllerchange", handleControllerChange);
    navigator.serviceWorker.register("/sw.js", { scope: "/" })
      .then(reg => {
        if (!active) return;
        registration = reg;
        updateRegistrationRef.current = reg;
        announceWaitingWorker();
        reg.addEventListener("updatefound", handleUpdateFound);
        reg.update().catch(() => {});
      })
      .catch(error => console.error("ANTOR RIFT service worker registration failed:", error));

    checkLiveBuild();
    pollId = window.setInterval(checkLiveBuild, 45000);
    window.addEventListener("focus", checkAgain);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      active = false;
      if (pollId) window.clearInterval(pollId);
      window.removeEventListener("focus", checkAgain);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      navigator.serviceWorker.removeEventListener("controllerchange", handleControllerChange);
      registration?.removeEventListener("updatefound", handleUpdateFound);
    };
  }, []);

  async function applyPwaUpdate() {
    setPwaUpdating(true);
    updateApplyingRef.current = true;
    const registration = updateRegistrationRef.current;

    try {
      if (registration) {
        await registration.update();
        let waitingWorker = registration.waiting;

        if (!waitingWorker && registration.installing) {
          const installingWorker = registration.installing;
          await new Promise(resolve => {
            let finished = false;
            const finish = () => {
              if (finished) return;
              finished = true;
              resolve();
            };
            installingWorker.addEventListener("statechange", () => {
              if (["installed", "activated", "redundant"].includes(installingWorker.state)) finish();
            });
            window.setTimeout(finish, 8000);
          });
          waitingWorker = registration.waiting;
        }

        if (waitingWorker) {
          waitingWorker.postMessage({ type: "SKIP_WAITING" });
          window.setTimeout(() => window.location.reload(), 8000);
          return;
        }
      }
    } catch (error) {
      console.warn("ANTOR RIFT update activation fallback:", error);
    }

    // A version.json-only change still updates the app on reload.
    window.location.reload();
  }

 
useEffect(() => {
    if (!firebaseReady) return;
    const unsubAuth = onAuthStateChanged(auth, async current => {
      setUser(current);
      setIsAdmin(false);

      if (current) {
        try {
          const adminSnap = await getDoc(doc(db, "admins", current.uid));
          const record = adminSnap.exists() ? adminSnap.data() : null;
          const owner = current.uid === OWNER_UID;
          setAdminRecord(owner ? { ...(record || {}), role:"owner", enabled:true, name:"Sajal Hossen Antor" } : record);
          setIsAdmin(owner || !!(record && record.enabled === true && ["admin","coFounder","higherAdmin","staff"].includes(record.role)));

        } catch (error) {
          console.error(error);
          setIsAdmin(false);
          setAdminRecord(null);
        }
      } else {
        setAdminRecord(null);
      }
    });
        const unsubGames = onSnapshot(collection(db,"games"), snap => {
      if (!snap.empty) setGames(snap.docs.map(d => ({id:d.id,...d.data()})));
    }, err => setNotice("Games: " + err.message));

    const unsubGiveaways = onSnapshot(collection(db,"giveaways"), snap => {
      setGiveaways(snap.docs.map(d => ({id:d.id,...d.data()})));
    }, err => setNotice("Giveaways: " + err.message));

    const unsubNews = onSnapshot(collection(db,"announcements"), snap => {
      if (!snap.empty) setNews(snap.docs.map(d => ({id:d.id,...d.data()})));
    }, err => setNotice("Updates: " + err.message));

    const unsubSettings = onSnapshot(doc(db,"site","settings"), snap => {
      if (snap.exists()) {
        setSettings({...starterSettings,...snap.data()});
        setEditSettings({...starterSettings,...snap.data()});
      }
    }, err => setNotice("Settings: " + err.message));

    const unsubMaintenance = onSnapshot(doc(db,"site","maintenance"), snap => {
      const data = snap.exists() ? snap.data() : {};
      const nextMaintenance = {
        enabled: data.enabled === true,
        message: data.message || defaultMaintenance.message,
        expectedTime: data.expectedTime || defaultMaintenance.expectedTime
      };
      setMaintenance(nextMaintenance);
      setEditMaintenance(nextMaintenance);
      setMaintenanceLoaded(true);
    }, err => {
      setMaintenanceLoaded(true);
      setNotice("Maintenance: " + err.message);
    });

    const unsubLeadership = onSnapshot(collection(db,"leadership"), snap => {
      setLeadership(snap.docs.map(d => ({id:d.id,...d.data()})));
    }, err => setNotice("Leadership: " + err.message));
    const unsubAdmins = onSnapshot(collection(db,"admins"), snap => {
      setAdminMembers(snap.docs.map(d => ({id:d.id,...d.data()})));
    }, () => setAdminMembers([]));
    return () => {
      unsubAuth();
      unsubGames();
      unsubGiveaways();
      unsubNews();
      unsubSettings();
      unsubMaintenance();
      unsubLeadership();
      unsubAdmins();
    };
  }, []);
  

  const isOwner = !!user && user.uid === OWNER_UID;
  const isCoFounder = !isOwner && isAdmin && adminRecord?.role === "coFounder";
  // Owner and Co-Founder receive full website access. Only Owner controls Co-Founder status.
  const can = key => isOwner || isCoFounder || (
    isAdmin && adminRecord?.enabled === true &&
    Array.isArray(adminRecord?.permissions) && adminRecord.permissions.includes(key)
  );
  const canManageStaff = isOwner || isCoFounder;

  useEffect(() => {
    if (!firebaseReady || !(can("viewApplications") || can("manageApplications"))) { setApplications([]); return; }
    return onSnapshot(query(collection(db,"applications"),orderBy("createdAt","desc")), snap => {
      setApplications(snap.docs.map(d => ({id:d.id,...d.data()})));
    }, err => setNotice("Applications: " + err.message));
  }, [isAdmin, adminRecord, user]);

  useEffect(() => {
    if (!firebaseReady || !can("manageGiveaways")) { setGiveawayEntries([]); return; }
    return onSnapshot(query(collection(db,"giveawayEntries"),orderBy("createdAt","desc")), snap => {
      setGiveawayEntries(snap.docs.map(d => ({id:d.id,...d.data()})));
    }, err => setNotice("Giveaway entries: " + err.message));
  }, [isAdmin, adminRecord, user]);

  useEffect(() => {
    if (!firebaseReady || !(can("viewContactMessages") || can("manageContactMessages"))) { setContactMessages([]); return; }
    return onSnapshot(query(collection(db,"contactMessages"),orderBy("createdAt","desc")), snap => {
      setContactMessages(snap.docs.map(d => ({id:d.id,...d.data()})));
    }, err => setNotice("Contact messages: " + err.message));
  }, [isAdmin, adminRecord, user]);

  const activeGames = useMemo(() => games.filter(g => g.application === true), [games]);
  const visibleGames = useMemo(() => games.filter(g => filter === "All" || g.type === filter), [games,filter]);

  function go(id) { setSection(id); setMobileMenu(false); window.scrollTo({top:0,behavior:"smooth"}); }
  function notify(message) { setNotice(message); window.setTimeout(() => setNotice(""), 5200); }
  async function registerPushSubscription({ askPermission = false } = {}) {
    if (!firebaseReady || !app) throw new Error("Firebase is not connected.");
    if (!("Notification" in window) || !("serviceWorker" in navigator)) {
      throw new Error("This browser does not support web push notifications.");
    }
    if (!(await isSupported())) throw new Error("Firebase push notifications are not supported by this browser.");
    if (!FIREBASE_VAPID_KEY || FIREBASE_VAPID_KEY.includes("PASTE_")) {
      throw new Error("Firebase Web Push VAPID public key is missing. Add VITE_FIREBASE_VAPID_KEY to your .env and Netlify settings.");
    }

    let permission = Notification.permission;
    if (permission !== "granted" && askPermission) permission = await Notification.requestPermission();
    if (permission !== "granted") {
      if (permission === "denied") throw new Error("Notifications are blocked for this site. Open browser Site settings → Notifications and allow antor-rift.netlify.app.");
      throw new Error("Notification permission was not granted.");
    }

    let registration = await navigator.serviceWorker.getRegistration("/");
    if (!registration) registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    await navigator.serviceWorker.ready;

    const messaging = getMessaging(app);
    const token = await getToken(messaging, {
      vapidKey: FIREBASE_VAPID_KEY,
      serviceWorkerRegistration: registration
    });
    if (!token) throw new Error("Firebase did not return a push token. Try again after refreshing the app.");

    const response = await fetch("/.netlify/functions/register-push-token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, userAgent: navigator.userAgent.slice(0, 240) })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "Could not save this device's notification subscription.");
    return result;
  }

  async function enablePushNotifications() {
    if (pushBusy || pushEnabled) return;
    setPushBusy(true);
    try {
      await registerPushSubscription({ askPermission: true });
      setPushEnabled(true);
      notify("ANTOR RIFT notifications are enabled on this device!");
    } catch (error) {
      console.error("ANTOR RIFT push subscription:", error);
      notify(error.message || "Could not enable notifications.");
    } finally {
      setPushBusy(false);
    }
  }

  async function sendContentPush({ type, title, body, url }) {
    try {
      if (!auth?.currentUser) throw new Error("Please sign in to the Admin Dashboard again.");
      const idToken = await auth.currentUser.getIdToken();
      const response = await fetch("/.netlify/functions/send-push-notification", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${idToken}`
        },
        body: JSON.stringify({ type, title, body, url })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "The notification service is not configured yet.");
      return { ok: true, ...result };
    } catch (error) {
      console.error("ANTOR RIFT notification send failed:", error);
      return { ok: false, error: error.message || "Notification send failed." };
    }
  }

  // If a visitor previously allowed notifications, refresh and sync this device's token.
  useEffect(() => {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    let active = true;
    registerPushSubscription({ askPermission: false })
      .then(() => { if (active) setPushEnabled(true); })
      .catch(error => console.warn("ANTOR RIFT push token refresh:", error));
    return () => { active = false; };
  }, []);

  // Messages received while the website is open are shown as an in-app toast.
  useEffect(() => {
    let active = true;
    let unsubscribe = null;
    (async () => {
      if (!firebaseReady || !app || !(await isSupported())) return;
      const messaging = getMessaging(app);
      const stop = onMessage(messaging, payload => {
        const title = payload.notification?.title || "ANTOR RIFT";
        const body = payload.notification?.body || "You have a new update.";
        const target = typeof payload.data?.url === "string" && payload.data.url.startsWith("/") && !payload.data.url.startsWith("//")
          ? payload.data.url
          : "/";
        if (active) notify(`${title}: ${body}`);
        if (active && "Notification" in window && Notification.permission === "granted") {
          navigator.serviceWorker.ready
            .then(registration => registration.showNotification(title, {
              body,
              icon: "/icons/icon-192.png",
              badge: "/icons/icon-192.png",
              data: { url: target },
              tag: `antor-rift-foreground-${Date.now()}`
            }))
            .catch(error => console.warn("ANTOR RIFT foreground system notification:", error));
        }
      });
      if (active) unsubscribe = stop;
      else stop();
    })().catch(error => console.warn("ANTOR RIFT foreground messaging:", error));
    return () => { active = false; unsubscribe?.(); };
  }, []);
async function submitContact(e) {
  e.preventDefault();
  if (!contactMessage.name.trim() || !contactMessage.email.trim() || !contactMessage.message.trim()) {
    return notify("Please complete your name, email and message.");
  }
  if (!firebaseReady) return notify("The contact service is not connected yet. Please try again later.");

  setBusy(true);
  try {
    await addDoc(collection(db, "contactMessages"), {
      name: contactMessage.name.trim(),
      email: contactMessage.email.trim(),
      subject: contactMessage.subject.trim(),
      message: contactMessage.message.trim(),
      status: "New",
      createdAt: serverTimestamp()
    });

    const service = import.meta.env.VITE_EMAILJS_SERVICE_ID;
    const template = import.meta.env.VITE_EMAILJS_CONTACT_TEMPLATE_ID;
    const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
    let emailSent = false;

    if (service && template && publicKey) {
      try {
        await sendEmailJs(service, template, {
          to_email: BUSINESS_EMAIL,
          from_name: contactMessage.name,
          from_email: contactMessage.email,
          reply_to: contactMessage.email,
          subject: contactMessage.subject || "Website Contact Message",
          message: contactMessage.message
        }, publicKey);
        emailSent = true;
      } catch (emailError) {
        console.error("EmailJS notification failed:", emailError);
      }
    }

    notify(emailSent
      ? "Message sent and saved successfully."
      : "Message saved successfully. Email notification is not configured yet.");
    setContactMessage({ name: "", email: "", subject: "", message: "" });
  } catch (error) {
    console.error(error);
    notify("Message could not be saved: " + error.message);
  } finally {
    setBusy(false);
  }
}
  async function submitApplication(e) {
    e.preventDefault();
    if (!firebaseReady) return notify("Firebase is not connected yet. Add your Firebase web config first.");
    if (!application.name.trim() || !application.email.trim() || !application.game) return notify("Please complete your name, email and game.");
    setBusy(true);
    try {
      await addDoc(collection(db,"applications"), {...application, status:"New", createdAt:serverTimestamp()});
      const service = import.meta.env.VITE_EMAILJS_SERVICE_ID;
      const template = import.meta.env.VITE_EMAILJS_APPLICATION_TEMPLATE_ID;
      const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
      if (service && template && publicKey) {
        try {
          await sendEmailJs(service, template, {
            to_email: settings.applicationEmail || BUSINESS_EMAIL,
            applicant_name: application.name,
            applicant_email: application.email,
            game_name: application.game,
            discord_name: application.discord,
            message: application.message
          }, publicKey);
          notify("Application submitted. Email notification sent.");
        } catch (err) { console.error(err); notify("Application saved. Email notification needs EmailJS setup."); }
      } else notify("Application submitted successfully. You will receive interview details on this page.");
      setApplication({name:"",email:"",game:"Grand Bangla RP",discord:"",message:""});
      go("thanks");
    } catch (err) { notify("Could not submit: " + err.message); }
    finally { setBusy(false); }
  }

  async function submitGiveaway(e) {
    e.preventDefault();
    if (!firebaseReady) return notify("Connect Firebase to enter giveaways.");
    if (!activeGiveaway) return;
    setBusy(true);
    try {
      await addDoc(collection(db,"giveawayEntries"),{giveawayId:activeGiveaway,...entry,createdAt:serverTimestamp()});
      notify("Your giveaway entry has been submitted.");
      setEntry({name:"",email:"",discord:""});
    } catch(err) { notify("Could not enter: "+err.message); }
    finally { setBusy(false); }
  }

  async function doLogin(e) {
    e.preventDefault();
    if (!firebaseReady) return notify("Firebase configuration is missing.");
    setBusy(true);
    try { await signInWithEmailAndPassword(auth,login.email,login.password); setLogin({email:"",password:""}); notify("Login successful."); }
    catch(err) { notify("Login failed: "+err.message); }
    finally { setBusy(false); }
  }

  async function addGame(e) {
    e.preventDefault();
    if (!can("manageGames")) return notify("You do not have permission to manage games.");
    try {
      const publishedGame = { ...newGame };
      await addDoc(collection(db,"games"),{...publishedGame,createdAt:serverTimestamp()});
      setNewGame({name:"",genre:"",type:"Online",icon:"🎮",url:"",description:"",application:false});
      const push = await sendContentPush({
        type: "game",
        title: `New Game Added: ${publishedGame.name}`,
        body: publishedGame.description || `${publishedGame.name} has been added to the ANTOR RIFT game library.`,
        url: "/games"
      });
      const pushSummary = !push.ok
        ? `Game added, but push could not be sent: ${push.error}`
        : push.targetCount === 0
          ? "Game added. No devices have enabled notifications yet."
          : `Game added. FCM accepted ${push.successCount || 0}/${push.targetCount} subscribed device notifications.`;
      notify(pushSummary);
    } catch(err) { notify("Could not add game: "+err.message); }
  }
  async function addPost(kind,e) {
    e.preventDefault();
    if (kind === "giveaway" && !can("manageGiveaways")) return notify("You do not have permission.");
    if (kind !== "giveaway" && !(can("manageAnnouncements") || can("manageUpdates"))) return notify("You do not have permission.");
    const col = kind === "giveaway" ? "giveaways" : "announcements";
    const publishedPost = { ...newPost };
    const data = kind === "giveaway"
      ? {title:publishedPost.title,description:publishedPost.description,prize:publishedPost.prize,status:"Open",active:true,createdAt:serverTimestamp()}
      : {title:publishedPost.title,body:publishedPost.description,date:new Date().toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka" }),createdAt:serverTimestamp()};
    try {
      await addDoc(collection(db,col),data);
      setNewPost({title:"",description:"",prize:""});
      const isGiveaway = kind === "giveaway";
      const push = await sendContentPush({
        type: isGiveaway ? "giveaway" : "announcement",
        title: isGiveaway ? `New Giveaway: ${publishedPost.title}` : `ANTOR RIFT Update: ${publishedPost.title}`,
        body: isGiveaway
          ? `${publishedPost.prize ? `Prize: ${publishedPost.prize}. ` : ""}${publishedPost.description || "Open ANTOR RIFT to see the giveaway details."}`
          : (publishedPost.description || "A new update is available on ANTOR RIFT."),
        url: isGiveaway ? "/giveaways" : "/updates"
      });
      const pushSummary = !push.ok
        ? `Published successfully, but push could not be sent: ${push.error}`
        : push.targetCount === 0
          ? "Published successfully. No devices have enabled notifications yet."
          : `Published successfully. FCM accepted ${push.successCount || 0}/${push.targetCount} subscribed device notifications.`;
      notify(pushSummary);
    }
    catch(err) { notify("Publish failed: "+err.message); }
  }

async function saveSettings(e) {
  e.preventDefault();
  if (!canManageStaff) return notify("Only the Owner or Co-Founder can change site settings.");

  try {
    await setDoc(doc(db, "site", "settings"), editSettings, { merge: true });
    notify("Website settings saved.");
  } catch (err) {
    notify("Could not save settings: " + err.message);
  }
}

async function addMusicTrack(e) {
  e.preventDefault();

  if (!canManageStaff) {
    return notify("Only Owner or Co-Founder can manage music.");
  }

  const title = musicForm.title.trim();
  const artist = musicForm.artist.trim();
  const audioUrl = musicForm.audioUrl.trim();

  if (!title || !audioUrl) {
    return notify("Please enter song title and direct MP3/audio URL.");
  }

  try {
    const isLocalAudioPath = audioUrl.startsWith("/") && !audioUrl.startsWith("//");
    if (!isLocalAudioPath) {
      const parsedUrl = new URL(audioUrl);
      if (parsedUrl.protocol !== "https:") {
        return notify("Please use an HTTPS direct audio URL or a local /music/song.mp3 path.");
      }
      if (["youtube.com", "www.youtube.com", "youtu.be", "m.youtube.com", "music.youtube.com"].includes(parsedUrl.hostname.toLowerCase())) {
        return notify("YouTube links are not supported. Use a direct MP3/audio file URL.");
      }
    }

    await addDoc(collection(db, "musicTracks"), {
      title,
      artist: artist || "ANTOR RIFT",
      audioUrl,
      createdAt: serverTimestamp()
    });

    setMusicForm({ title: "", artist: "", audioUrl: "" });
    notify("MP3/audio track added successfully.");
  } catch (err) {
    notify("Please enter a valid HTTPS direct audio URL.");
  }
}

async function setDefaultMusic(trackId) {
  if (!canManageStaff) {
    return notify("Only Owner or Co-Founder can manage music.");
  }

  try {
    await setDoc(
      doc(db, "site", "settings"),
      { musicDefaultTrackId: trackId },
      { merge: true }
    );
    notify("Default song updated.");
  } catch (err) {
    notify("Could not set default song: " + err.message);
  }
}

async function deleteMusicTrack(trackId) {
  if (!canManageStaff) {
    return notify("Only Owner or Co-Founder can manage music.");
  }

  if (!window.confirm("Delete this music track?")) return;

  try {
    await deleteDoc(doc(db, "musicTracks", trackId));

    if (settings.musicDefaultTrackId === trackId) {
      await setDoc(
        doc(db, "site", "settings"),
        { musicDefaultTrackId: "" },
        { merge: true }
      );
    }

    notify("Music track deleted.");
  } catch (err) {
    notify("Could not delete music: " + err.message);
  }
}


  async function saveMaintenance(e) {
    e.preventDefault();
    if (!isOwner) return notify("Only the Owner can control Maintenance Mode.");
    const payload = {
      enabled: editMaintenance.enabled === true,
      message: editMaintenance.message.trim() || defaultMaintenance.message,
      expectedTime: editMaintenance.expectedTime.trim() || defaultMaintenance.expectedTime,
      updatedAt: serverTimestamp()
    };
    try {
      await setDoc(doc(db,"site","maintenance"), payload, {merge:true});
      notify("Maintenance settings saved.");
    } catch (err) {
      notify("Could not save maintenance settings: " + err.message);
    }
  }
  async function changeApplicationStatus(item,status) {
    if (!can("manageApplications")) return notify("You do not have permission to manage applications.");
    try { await updateDoc(doc(db,"applications",item.id),{status}); notify("Application status updated."); }
    catch(err) { notify(err.message); }
  }
  async function removeItem(col,id) {
    const allowed = col === "games" ? can("manageGames")
      : col === "giveaways" ? can("manageGiveaways")
      : col === "announcements" ? (can("manageAnnouncements") || can("manageUpdates"))
      : col === "updates" ? can("manageUpdates")
      : col === "leadership" ? can("manageLeadership")
      : col === "giveawayEntries" ? can("manageGiveaways")
      : col === "contactMessages" ? can("manageContactMessages")
      : col === "admins" ? (isOwner || (isCoFounder && adminMembers.some(m => m.id === id && ["higherAdmin", "admin", "staff"].includes(m.role))))
      : false;
    if (!allowed) return notify("You do not have permission to delete this item.");
    if (!window.confirm("Delete this item?")) return;
    try { await deleteDoc(doc(db,col,id)); notify("Deleted."); } catch(err) { notify(err.message); }
  }
  async function doLogout() { await signOut(auth); go("home"); notify("Logged out."); }

  const hasActiveGiveaway = giveaways.some(g => g.active !== false && g.status !== "Closed");
  const navItems = [["home","Home"],["about","About"],["games","Games"],["hub","Super App"],["live","Live"],["apply","Apply"],...(hasActiveGiveaway ? [["giveaways","Giveaways"]] : []),["downloads","Download Center"],["fun","Fun Zone"],["updates","Updates"],["contact","Contact"]];
  const socials = [
    {label:"YouTube",href:YOUTUBE_URL,Icon:Youtube},
    {label:"Discord",href:DISCORD_URL,Icon:MessageCircle},
    {label:"Email",href:`mailto:${BUSINESS_EMAIL}`,Icon:Mail}
  ];

  if (firebaseReady && !maintenanceLoaded && !isOwner) {
    return (
      <div className="ar-system-screen ar-loading-screen" role="status" aria-live="polite">
        <div className="ar-screen-grid" aria-hidden="true" />
        <div className="ar-screen-glow ar-glow-one" aria-hidden="true" />
        <div className="ar-screen-glow ar-glow-two" aria-hidden="true" />
        <div className="ar-screen-orbit ar-orbit-one" aria-hidden="true" />
        <div className="ar-screen-orbit ar-orbit-two" aria-hidden="true" />
        <div className="ar-screen-content">
          <div className="ar-screen-brand">
            <img src="/images/antor-rift-logo.jpg" alt="ANTOR RIFT" />
            <span>ANTOR <b>RIFT</b><small>GAMING UNIVERSE</small></span>
          </div>
          <div className="ar-screen-kicker"><i /> SYSTEM INITIALIZATION <i /></div>
          <h1 className="ar-screen-heading">ENTERING THE <span>RIFT</span></h1>
          <p className="ar-screen-description">Connecting your universe. Preparing your experience.</p>
          <div className="ar-loader-visual"><span className="ar-loader-core">AR</span><i /><i /><i /></div>
          <div className="ar-progress"><span /></div>
          <div className="ar-progress-label"><span>INITIALIZING SYSTEM</span><span>PLEASE WAIT</span></div>
          <div className="ar-screen-tagline">PLAY <b>•</b> FIGHT <b>•</b> DOMINATE</div>
        </div>
        <div className="ar-screen-version">ANTOR RIFT UNIVERSE <span>V1.0</span></div>
      </div>
    );
  }

  if (maintenance.enabled && !isOwner) {
    return (
      <div className="ar-system-screen ar-maintenance-screen" role="status" aria-live="polite">
        <div className="ar-screen-grid" aria-hidden="true" />
        <div className="ar-screen-glow ar-glow-one" aria-hidden="true" />
        <div className="ar-screen-glow ar-glow-two" aria-hidden="true" />
        <div className="ar-screen-orbit ar-orbit-one" aria-hidden="true" />
        <div className="ar-screen-orbit ar-orbit-two" aria-hidden="true" />
        <div className="ar-screen-content ar-maintenance-content">
          <div className="ar-screen-brand">
            <img src="/images/antor-rift-logo.jpg" alt="ANTOR RIFT" />
            <span>ANTOR <b>RIFT</b><small>GAMING UNIVERSE</small></span>
          </div>
          <div className="ar-maintenance-symbol"><span>⚙</span><i /><i /><i /></div>
          <div className="ar-screen-kicker ar-maintenance-kicker"><i /> TEMPORARILY OFFLINE <i /></div>
          <h1 className="ar-screen-heading">THE RIFT IS <span>UPGRADING</span></h1>
          <p className="ar-screen-description">{maintenance.message}</p>
          <div className="ar-maintenance-status"><span /> MAINTENANCE IN PROGRESS</div>
          {maintenance.expectedTime && <div className="ar-return-time"><small>EXPECTED RETURN</small><b>{maintenance.expectedTime}</b></div>}
          <div className="ar-screen-tagline">THANK YOU FOR YOUR PATIENCE</div>
        </div>
        <div className="ar-screen-version">ANTOR RIFT UNIVERSE <span>V1.0</span></div>
      </div>
    );
  }

  return <div className="app-shell">
    {pwaUpdateAvailable && <aside className="pwa-update-banner" role="status" aria-live="polite">
      <div className="pwa-update-mark"><Sparkles size={19}/></div>
      <div className="pwa-update-copy">
        <strong>ANTOR RIFT UPDATE AVAILABLE</strong>
        <span>A new version is ready. Update the app without reinstalling.</span>
      </div>
      <button className="pwa-update-action" onClick={applyPwaUpdate} disabled={pwaUpdating}>
        {pwaUpdating ? "UPDATING…" : "UPDATE NOW"}
      </button>
      <button className="pwa-update-later" onClick={() => setPwaUpdateAvailable(false)} aria-label="Dismiss update notice">×</button>
    </aside>}
    {section !== "admin" && (
      <PlayerUtilityBar
        tracks={musicTracks}
        defaultTrackId={settings.musicDefaultTrackId || ""}
      />
    )}
    <div className="topline"><span><Zap size={13}/> THE OFFICIAL ANTOR RIFT GAMING HUB</span><span>PLAY • FIGHT • DOMINATE</span></div>
    <header className="header">
      <button className="brand" onClick={()=>go("home")}><img src="/images/antor-rift-logo.jpg" alt="ANTOR RIFT logo"/><span>ANTOR <b>RIFT</b><small>GAMING UNIVERSE</small></span></button>
      <nav className={mobileMenu?"nav open":"nav"}>{navItems.map(([id,label])=><button key={id} className={section===id?"active":""} onClick={()=>go(id)}>{label}</button>)}</nav>
      <div className="header-actions">
        <button className="notification-shortcut" onClick={enablePushNotifications} disabled={pushBusy || pushEnabled} aria-label={pushEnabled ? "Notifications enabled" : "Enable ANTOR RIFT notifications"} title={pushEnabled ? "Notifications are enabled on this device" : "Allow ANTOR RIFT push notifications"}>
          <Bell size={15}/> {pushBusy ? "CONNECTING…" : pushEnabled ? "NOTIFICATIONS ON" : "ENABLE NOTIFICATIONS"}
        </button>
        <button className="admin-shortcut" onClick={()=>go("admin")}><ShieldCheck size={16}/> Admin</button>
        <button className="menu-toggle" onClick={()=>setMobileMenu(!mobileMenu)} aria-label="Toggle menu">{mobileMenu?<X/>:<Menu/>}</button>
      </div>
    </header>

    {notice && <div className="toast"><CheckCircle2 size={17}/>{notice}<button onClick={()=>setNotice("")}><X size={15}/></button></div>}

    <main>
      {section==="home" && <>
        <section className="hero">
          <div className="hero-copy"><div className="eyebrow"><span className="pulse"></span> WELCOME TO MY WORLD</div><h1>ENTER THE<br/><span>RIFT.</span></h1><p className="hero-lead">Gaming, community, competition and entertainment. Everything from the ANTOR RIFT universe, all in one place.</p>
            <div className="hero-buttons"><button className="btn primary" onClick={()=>go("games")}>Explore Games <ArrowUpRight size={17}/></button><button className="btn ghost" onClick={()=>go("live")}>Watch Live <Youtube size={17}/></button></div>
            <div className="hero-socials">{socials.map(({label,href,Icon})=><a key={label} href={href} target="_blank" rel="noreferrer"><Icon size={17}/>{label}</a>)}</div>
          </div>
          <div className="hero-visual"><div className="orbit orbit-one"></div><div className="orbit orbit-two"></div><div className="portrait-frame"><img src="/images/antor-photo-1.webp" alt="Antor Rift profile"/></div><div className="floating-tag tag-top"><Activity size={15}/> GAMER • CREATOR</div><div className="floating-tag tag-bottom"><span className="live-dot"></span> COMMUNITY ONLINE</div><div className="hero-mark">AR</div></div>
          <div className="hero-bottom"><span>01 / 09</span><span>SCROLL TO EXPLORE <ChevronDown size={15}/></span><span>EST. ANTOR RIFT</span></div>
        </section>
        <section className="section-wrap"><div className="section-heading"><div><span className="eyebrow">WHAT YOU CAN DO HERE</span><h2>ONE HUB. <span>ALL ACCESS.</span></h2></div><p>Jump into games, catch a livestream, join the community or take a break in the Fun Zone.</p></div>
          <div className="feature-grid">
            <Feature icon={<Gamepad2/>} number="01" title="Gaming Library" body="Explore the games I play and open their official pages." onClick={()=>go("games")}/>
            <Feature icon={<Users/>} number="02" title="Join the Community" body="Apply for selected online games and community roles." onClick={()=>go("apply")}/>
            {hasActiveGiveaway && <Feature icon={<Trophy/>} number="03" title="Giveaways" body="Check active community events and prize announcements." onClick={()=>go("giveaways")}/> }
            <Feature icon={<CircleHelp/>} number="04" title="Fun Zone" body="Try a quick gaming quiz and challenge your knowledge." onClick={()=>go("fun")}/>
          </div>
        </section>
        <section className="section-wrap compact"><div className="section-heading"><div><span className="eyebrow">CURRENT COLLECTION</span><h2>GAMES I <span>PLAY.</span></h2></div><button className="text-link" onClick={()=>go("games")}>View all games <ArrowUpRight size={16}/></button></div><div className="game-grid">{games.filter(g=>g.featured).slice(0,4).map((g,i)=><GameCard key={g.id||g.name} game={g} index={i}/>)}</div></section>
        {<section className="section-wrap leadership-wrap"><div className="section-heading"><div><span className="eyebrow">THE PEOPLE BEHIND THE RIFT</span><h2>OUR <span>LEADERSHIP.</span></h2></div><p>Meet the team guiding the ANTOR RIFT community.</p></div><div className="leadership-grid">{leadership.filter(m=>m.active !== false).length ? leadership.filter(m=>m.active !== false).map(m=><article className="leader-card" key={m.id}><img src={m.photoUrl || "/images/antor-profile.jpg"} alt={m.name}/><div className="leader-info"><span className="leader-position">{m.position}</span><h3>{m.name}</h3><p>{m.description}</p><div className="leader-stars">{"★".repeat(Math.max(0,Math.min(5,Number(m.rating)||0)))}</div>{m.socialUrl && <a href={m.socialUrl} target="_blank" rel="noreferrer">Social Profile <ArrowUpRight size={14}/></a>}</div></article>) : <div className="empty-state">Leadership profiles will appear here soon.</div>}</div></section>}
        <section className="cta-band"><div><span className="eyebrow">YOUR NEXT ADVENTURE STARTS HERE</span><h2>READY TO JOIN<br/><span>THE RIFT?</span></h2></div><button className="btn primary" onClick={()=>go("apply")}>Apply to Join <ArrowUpRight size={17}/></button></section>
      </>}

      {section==="about" && <PageIntro eyebrow="THE PERSON BEHIND THE CHANNEL" title={<>ABOUT <span>ANTOR RIFT.</span></>}><div className="about-layout"><img className="about-photo" src="/images/antor-about.webp" alt="Antor Rift"/><div><p className="big-copy">I’m Antor Rift. Welcome to my gaming universe.</p><p>This website brings my gaming content, community links, live streams, giveaways and applications together in one place. Explore the games, join the community and stay updated.</p><div className="about-stats"><div><b>ALL</b><small>GAMING</small></div><div><b>ONE</b><small>COMMUNITY</small></div><div><b>AR</b><small>UNIVERSE</small></div></div><button className="btn primary" onClick={()=>go("contact")}>Get in touch <ArrowUpRight size={16}/></button></div></div></PageIntro>}

      {section==="games" && <PageIntro eyebrow="THE GAME LIBRARY" title={<>GAMES IN MY <span>WORLD.</span></>}><div className="filter-row">{["All","Online","Roleplay","PC"].map(f=><button key={f} className={filter===f?"filter active":"filter"} onClick={()=>setFilter(f)}>{f}</button>)}</div><div className="game-grid full">{visibleGames.map((g,i)=><GameCard key={g.id||g.name} game={g} index={i}/>)}</div><div className="note-strip"><Sparkles size={18}/> New games can be added from the Admin Dashboard. Some game links are official store or community pages.</div></PageIntro>}

      {section==="hub" && <SuperAppCenter games={games} news={news} onOpenGame={id=>go(id)} /> }

      {section==="live" && <PageIntro eyebrow="LIVE STREAM CENTRAL" title={<>CATCH THE <span>LIVE ACTION.</span></>}><p className="page-lead">All official streaming destinations in one place. A stream will appear here when the channel is live.</p><div className="live-grid"><LiveCard title="YouTube Live" desc="Watch gaming streams and videos on the official channel." href={settings.liveYoutube||YOUTUBE_URL} icon={<Youtube/>}/><LiveCard title="Facebook Live" desc="Facebook streaming link. Add your page URL in Admin Settings." href={settings.liveFacebook} icon={<Globe2/>}/><LiveCard title="Twitch" desc="Twitch streaming link. Add your channel URL in Admin Settings." href={settings.liveTwitch} icon={<Activity/>}/></div><div className="note-strip"><span className="live-dot"></span> This page does not detect live status automatically yet. It opens your streaming channel.</div></PageIntro>}

      {section==="apply" && <PageIntro eyebrow="BECOME PART OF THE COMMUNITY" title={<>YOUR JOURNEY. <span>YOUR APPLICATION.</span></>}><p className="page-lead">Choose an available online game and send your application. Selected applicants will receive interview details through Discord.</p><div className="apply-layout"><form className="panel-form" onSubmit={submitApplication}><h3><ListChecks/> Application Form</h3><label>Your name<input required value={application.name} onChange={e=>setApplication({...application,name:e.target.value})} placeholder="Enter your name"/></label><label>Email address<input required type="email" value={application.email} onChange={e=>setApplication({...application,email:e.target.value})} placeholder="you@example.com"/></label><label>Discord username<input value={application.discord} onChange={e=>setApplication({...application,discord:e.target.value})} placeholder="Your Discord username"/></label><label>Select game<select value={application.game} onChange={e=>setApplication({...application,game:e.target.value})}>{activeGames.map(g=><option key={g.id||g.name} value={g.name}>{g.name}</option>)}</select></label><label>Why do you want to join?<textarea rows="4" value={application.message} onChange={e=>setApplication({...application,message:e.target.value})} placeholder="Tell us a little about yourself..."/></label><button className="btn primary wide" disabled={busy||activeGames.length===0}>{busy?"Submitting...":"Submit Application"} <Send size={16}/></button><small className="form-foot">Your application details are stored securely in the connected Firebase project.</small></form><aside className="apply-aside"><div className="aside-icon"><ShieldCheck size={26}/></div><h3>What happens next?</h3><ol><li><b>01</b><span>Submit your application with accurate details.</span></li><li><b>02</b><span>The admin team reviews your application.</span></li><li><b>03</b><span>Use the Discord interview link below for the next step.</span></li></ol><a className="btn discord-btn" href={settings.interviewUrl||DISCORD_URL} target="_blank" rel="noreferrer">Open Discord Interview <ExternalLink size={16}/></a><p className="tiny-note">Only games marked “Application Open” by the admin appear in the game selector.</p></aside></div></PageIntro>}

      {section==="downloads" && <PageIntro eyebrow="ANTOR RIFT DOWNLOADS" title={<>DOWNLOAD <span>CENTER.</span></>}><div className="hub-panel download-center-panel"><h3>ANTOR RIFT DOWNLOADS</h3><p>Download files shared by Antor Rift.</p>{DOWNLOAD_URL ? <a className="btn primary" href={DOWNLOAD_URL} download>Download Now <ArrowUpRight size={16}/></a> : <p className="download-missing">Download link has not been configured yet.</p>}</div></PageIntro>}
      {section==="thanks" && <PageIntro eyebrow="APPLICATION RECEIVED" title={<>THANKS FOR <span>APPLYING.</span></>}><div className="thanks-card"><CheckCircle2 size={44}/><h3>Your application has been submitted.</h3><p>Keep an eye on your email and Discord. You can use the interview link below to join the ANTOR RIFT community.</p><a className="btn primary" href={settings.interviewUrl||DISCORD_URL} target="_blank" rel="noreferrer">Discord Interview Link <ExternalLink size={16}/></a><button className="text-link" onClick={()=>go("home")}>Back to Home</button></div></PageIntro>}

      {section==="giveaways" && hasActiveGiveaway && <PageIntro eyebrow="COMMUNITY EVENTS & REWARDS" title={<>THE GIVEAWAY <span>ZONE.</span></>}><div className="giveaway-grid">{giveaways.filter(g=>g.active!==false && g.status!=="Closed").map(g=><article className="giveaway-card" key={g.id||g.title}><div className="giveaway-icon"><Gift size={28}/></div><span className="status-pill">{g.status||"Open"}</span><h3>{g.title}</h3><p>{g.description}</p><div className="prize-line"><Trophy size={16}/> {g.prize||"Community reward"}</div><button className="btn primary" onClick={()=>{setActiveGiveaway(g.id||g.title);go("giveaway-entry")}}>Enter Giveaway <ArrowUpRight size={16}/></button></article>)}</div><p className="tiny-note">Giveaway eligibility, closing dates and winner announcements will be published with each event. Never share passwords or payment details to enter.</p></PageIntro>}

      {section==="giveaway-entry" && hasActiveGiveaway && giveaways.some(g=>(g.id||g.title)===activeGiveaway && g.active!==false && g.status!=="Closed") && <PageIntro eyebrow="COMMUNITY GIVEAWAY" title={<>ENTER THE <span>DRAW.</span></>}><form className="panel-form narrow" onSubmit={submitGiveaway}><h3><Gift/> Giveaway Entry</h3><label>Your name<input required value={entry.name} onChange={e=>setEntry({...entry,name:e.target.value})}/></label><label>Email<input required type="email" value={entry.email} onChange={e=>setEntry({...entry,email:e.target.value})}/></label><label>Discord username<input required value={entry.discord} onChange={e=>setEntry({...entry,discord:e.target.value})}/></label><button className="btn primary wide" disabled={busy}>{busy?"Submitting...":"Submit Entry"} <ArrowUpRight size={16}/></button></form></PageIntro>}

      {section==="fun" && <PageIntro eyebrow="TAKE A BREAK" title={<>WELCOME TO THE <span>FUN ZONE.</span></>}><div className="quiz-card"><div className="quiz-top"><span><Sparkles size={16}/> ANTOR RIFT GAMING QUIZ</span><span>{quizDone?`SCORE ${quizScore}/${quiz.length}`:`QUESTION ${quizIndex+1} / ${quiz.length}`}</span></div>{quizDone?<div className="quiz-result"><Trophy size={44}/><h3>Quiz completed!</h3><p>You scored {quizScore} out of {quiz.length}.</p><button className="btn primary" onClick={()=>{setQuizIndex(0);setQuizScore(0);setQuizDone(false)}}>Play Again <Zap size={16}/></button></div>:<><h3>{quiz[quizIndex].q}</h3><div className="quiz-options">{quiz[quizIndex].a.map((a,i)=><button key={a} onClick={()=>{if(i===quiz[quizIndex].correct)setQuizScore(s=>s+1);if(quizIndex===quiz.length-1)setQuizDone(true);else setQuizIndex(n=>n+1)}}>{String.fromCharCode(65+i)} <span>{a}</span><ChevronRight size={17}/></button>)}</div></>}</div><div className="fun-cards"><div><Star/><h3>Community Challenges</h3><p>Watch announcements for upcoming gaming challenges.</p></div><div><Users/><h3>Join the Discord</h3><p>Chat with the community and keep up with events.</p><a href={DISCORD_URL} target="_blank" rel="noreferrer">Open Discord <ArrowUpRight size={14}/></a></div></div></PageIntro>}

      {section==="updates" && <PageIntro eyebrow="LATEST FROM THE UNIVERSE" title={<>NEWS & <span>ANNOUNCEMENTS.</span></>}><div className="updates-list">{news.map((n,i)=><article className="update-card" key={n.id||n.title}><div className="update-number">{String(i+1).padStart(2,"0")}</div><div><small>{n.date||"ANTOR RIFT UPDATE"}</small><h3>{n.title}</h3><p>{n.body}</p></div><Bell/></article>)}</div></PageIntro>}

      
{section==="contact" && <PageIntro
  eyebrow="LET'S CONNECT"
  title={<>CONTACT <span>ANTOR RIFT.</span></>}
>
  <div className="contact-grid">
    <a href={`mailto:${BUSINESS_EMAIL}`}>
      <Mail/>
      <small>BUSINESS EMAIL</small>
      <b>{BUSINESS_EMAIL}</b>
      <ArrowUpRight/>
    </a>

    <a href={DISCORD_URL} target="_blank" rel="noreferrer">
      <MessageCircle/>
      <small>COMMUNITY</small>
      <b>Join the Discord</b>
      <ArrowUpRight/>
    </a>

    <a href={YOUTUBE_URL} target="_blank" rel="noreferrer">
      <Youtube/>
      <small>YOUTUBE</small>
      <b>@antorrift</b>
      <ArrowUpRight/>
    </a>
  </div>

  <div className="apply-layout">
    <form className="panel-form" onSubmit={submitContact}>
      <h3><MessageCircle/> Send Me a Message</h3>

      <label>Your Name
        <input
          required
          value={contactMessage.name}
          onChange={e=>setContactMessage({...contactMessage,name:e.target.value})}
          placeholder="Enter your name"
        />
      </label>

      <label>Your Email
        <input
          required
          type="email"
          value={contactMessage.email}
          onChange={e=>setContactMessage({...contactMessage,email:e.target.value})}
          placeholder="you@example.com"
        />
      </label>

      <label>Subject
        <input
          value={contactMessage.subject}
          onChange={e=>setContactMessage({...contactMessage,subject:e.target.value})}
          placeholder="Message subject"
        />
      </label>

      <label>Your Message
        <textarea
          required
          rows="6"
          value={contactMessage.message}
          onChange={e=>setContactMessage({...contactMessage,message:e.target.value})}
          placeholder="Write your message here..."
        />
      </label>

      <button className="btn primary wide" disabled={busy}>
        {busy ? "Sending..." : "Send Message"}
        <Send size={16}/>
      </button>

      <small className="form-foot">
        Your message is saved securely in the ANTOR RIFT contact inbox. Email notification is optional.
      </small>
    </form>

    <aside className="apply-aside">
      <div className="aside-icon"><Mail size={26}/></div>
      <h3>Let's Talk!</h3>
      <p>Have a question, suggestion or collaboration idea? Send me a message.</p>
      <p><b>Email:</b> {BUSINESS_EMAIL}</p>
      <p>I'll reply to your email when I receive your message.</p>
    </aside>
  </div>
</PageIntro>}

      {section==="admin" && <PageIntro eyebrow="CONTROL CENTER" title={<>ADMIN <span>DASHBOARD.</span></>}>
        {!user ? <form className="panel-form narrow login-form" onSubmit={doLogin}><div className="aside-icon"><ShieldCheck size={27}/></div><h3>Secure Admin Login</h3><p>Sign in using the Gmail account authorized by the Owner.</p><label>Email<input required type="email" value={login.email} onChange={e=>setLogin({...login,email:e.target.value})}/></label><label>Password<input required type="password" value={login.password} onChange={e=>setLogin({...login,password:e.target.value})}/></label><button className="btn primary wide" disabled={busy}>{busy?"Signing in...":"Sign In"} <LogIn size={16}/></button></form>
        : !isAdmin ? <div className="denied-card"><ShieldCheck size={38}/><h3>Access not enabled</h3><p>This Gmail account is signed in, but the Owner has not granted dashboard access to this account.</p><button className="btn ghost" onClick={doLogout}>Sign out <LogIn size={16}/></button></div>
        : <div className="admin-layout"><aside className="admin-side"><div className="admin-user"><div className="admin-avatar">{(adminRecord?.name || user.displayName || user.email || "AR").slice(0,2).toUpperCase()}</div><div><b>{isOwner ? "Sajal Hossen Antor" : (adminRecord?.name || user.displayName || user.email)}</b><small>{isOwner ? "OWNER • FULL ACCESS" : (adminRecord?.position || adminRecord?.role || "STAFF").toString().toUpperCase()}</small></div></div>
          <div className="admin-userline"><b>{isOwner ? "OWNER CONTROL" : (adminRecord?.name || user.displayName || user.email)}</b><small>{isOwner ? "ALL PERMISSIONS" : "AUTHORIZED STAFF SESSION"}</small></div>

{[["overview","Overview",LayoutDashboard,true],["applications","Applications",ListChecks,can("viewApplications") || can("manageApplications")],["contacts","Contact Messages",Mail,can("viewContactMessages") || can("manageContactMessages")],["games","Games",Gamepad2,can("manageGames")],["giveaways","Giveaways",Gift,can("manageGiveaways")],["announcements","Announcements",Megaphone,can("manageAnnouncements") || can("manageUpdates")],["leadership","Leadership",Users,can("manageLeadership")],["staff","Staff Access",ShieldCheck,canManageStaff],["music","Music Manager",Activity,canManageStaff],["settings","Site Settings",Settings,canManageStaff],["maintenance","Maintenance Mode",Settings,isOwner]].filter(x=>x[3]).map(([id,label,Icon])=><button key={id} className={adminTab===id?"selected":""} onClick={()=>setAdminTab(id)}><Icon size={17}/>{label}</button>)}<button onClick={doLogout}><LogIn size={17}/>Log Out</button></aside>

         
          <div className="admin-content">
            {adminTab==="overview" && <><div className="admin-welcome"><div><small>WELCOME BACK</small><h3>{isOwner?"Owner Dashboard":(adminRecord?.name || user.displayName || user.email)}</h3><p className="staff-role-label">{isOwner?"OWNER — FULL CONTROL":(adminRecord?.position || "STAFF ACCESS")}</p></div><span className="status-pill">SECURE SESSION</span></div><div className="metric-grid"><Metric icon={<Users/>} label="Applications" value={can("viewApplications")?applications.length:"—"}/><Metric icon={<Gamepad2/>} label="Games" value={games.length}/><Metric icon={<Gift/>} label="Giveaways" value={giveaways.length}/><Metric icon={<Bell/>} label="Updates" value={news.length}/></div><div className="admin-hint"><Sparkles/><div><b>{isOwner?"You have complete Owner access.":"Your assigned access is active."}</b><p>{isOwner?"Manage leadership, assign staff permissions and control every website section.":"Only the sections assigned to this account are available in the dashboard."}</p></div></div></>}
            {adminTab==="applications" && (can("viewApplications") || can("manageApplications")) && <><AdminTitle title="Community Applications" desc="Review submissions and update their status."/>{applications.length===0?<Empty text="No applications received yet."/>:<div className="application-list">{applications.map(a=><article className="application-row" key={a.id}><div><span className="status-pill">{a.status||"New"}</span><h4>{a.name} <small>• {a.game}</small></h4><p>{a.email} {a.discord&&" • "+a.discord}</p><p>{a.message||"No message provided."}</p><a className="mail-reply" href={`mailto:${encodeURIComponent(a.email||"")}?subject=${encodeURIComponent("ANTOR RIFT Application Update")}`}><Mail size={14}/> Reply by Email</a></div>{can("manageApplications")&&<select value={a.status||"New"} onChange={e=>changeApplicationStatus(a,e.target.value)}><option>New</option><option>Reviewing</option><option>Interview</option><option>Accepted</option><option>Rejected</option></select>}</article>)}</div>}</>}
            {adminTab==="contacts" && (can("viewContactMessages") || can("manageContactMessages")) && <><AdminTitle title="Contact Inbox" desc="Messages sent through the public contact form."/>{contactMessages.length===0?<Empty text="No contact messages yet."/>:<div className="application-list">{contactMessages.map(m=><article className="application-row" key={m.id}><div><span className="status-pill">{m.status||"New"}</span><h4>{m.subject||"No subject"}</h4><p><b>{m.name}</b> • {m.email}</p><p>{m.message}</p><a className="mail-reply" href={`mailto:${encodeURIComponent(m.email||"")}?subject=${encodeURIComponent("ANTOR RIFT — Re: "+(m.subject||"Your message"))}`}><Mail size={14}/> Reply by Email</a></div>{can("manageContactMessages")&&<button className="icon-btn danger" onClick={()=>removeItem("contactMessages",m.id)}><Trash2 size={16}/></button>}</article>)}</div>}</>}
            {adminTab==="games" && can("manageGames") && <><AdminTitle title="Manage Games" desc="Add games and control application availability."/><form className="admin-form-grid" onSubmit={addGame}><input required placeholder="Game name" value={newGame.name} onChange={e=>setNewGame({...newGame,name:e.target.value})}/><input placeholder="Genre" value={newGame.genre} onChange={e=>setNewGame({...newGame,genre:e.target.value})}/><input placeholder="Icon emoji" value={newGame.icon} onChange={e=>setNewGame({...newGame,icon:e.target.value})}/><input placeholder="Game / community URL" value={newGame.url} onChange={e=>setNewGame({...newGame,url:e.target.value})}/><select value={newGame.type} onChange={e=>setNewGame({...newGame,type:e.target.value})}><option>Online</option><option>Roleplay</option><option>PC</option></select><label className="check-label"><input type="checkbox" checked={newGame.application} onChange={e=>setNewGame({...newGame,application:e.target.checked})}/> Application Open</label><input className="span-two" placeholder="Short description" value={newGame.description} onChange={e=>setNewGame({...newGame,description:e.target.value})}/><button className="btn primary"><Plus size={16}/> Add Game</button></form><div className="manage-list">{games.map(g=><div key={g.id||g.name}><span>{g.icon} {g.name}</span>{g.id&&<button className="icon-btn danger" onClick={()=>removeItem("games",g.id)}><Trash2 size={16}/></button>}</div>)}</div></>}
            {adminTab==="giveaways" && can("manageGiveaways") && <><AdminTitle title="Publish Giveaway" desc="Create community giveaway posts."/><form className="admin-form-grid" onSubmit={e=>addPost("giveaway",e)}><input required placeholder="Giveaway title" value={newPost.title} onChange={e=>setNewPost({...newPost,title:e.target.value})}/><input placeholder="Prize" value={newPost.prize} onChange={e=>setNewPost({...newPost,prize:e.target.value})}/><textarea className="span-two" placeholder="Description and rules" value={newPost.description} onChange={e=>setNewPost({...newPost,description:e.target.value})}/><button className="btn primary"><Plus size={16}/> Publish Giveaway</button></form><div className="manage-list">{giveaways.map(g=><div key={g.id||g.title}><span><Gift size={16}/> {g.title}</span>{g.id&&<button className="icon-btn danger" onClick={()=>removeItem("giveaways",g.id)}><Trash2 size={16}/></button>}</div>)}</div><AdminTitle title="Giveaway Entries" desc="Private entries are visible only to staff with giveaway management access."/>{giveawayEntries.length===0?<Empty text="No giveaway entries yet."/>:<div className="application-list">{giveawayEntries.map(entryItem=><article className="application-row" key={entryItem.id}><div><h4>{entryItem.name}</h4><p>{entryItem.email} {entryItem.discord&&" • "+entryItem.discord}</p><p>Giveaway ID: {entryItem.giveawayId}</p></div><button className="icon-btn danger" onClick={()=>removeItem("giveawayEntries",entryItem.id)}><Trash2 size={16}/></button></article>)}</div>}</>}
            {adminTab==="announcements" && (can("manageAnnouncements") || can("manageUpdates")) && <><AdminTitle title="Announcement Control" desc="Publish and manage website announcements."/><form className="admin-form-grid" onSubmit={e=>addPost("news",e)}><input required className="span-two" placeholder="Announcement title" value={newPost.title} onChange={e=>setNewPost({...newPost,title:e.target.value})}/><textarea className="span-two" placeholder="Write your announcement..." value={newPost.description} onChange={e=>setNewPost({...newPost,description:e.target.value})}/><button className="btn primary"><Plus size={16}/> Publish Announcement</button></form><div className="manage-list">{news.map(n=><div key={n.id||n.title}><span><Bell size={16}/> {n.title}</span>{n.id&&<button className="icon-btn danger" onClick={()=>removeItem("announcements",n.id)}><Trash2 size={16}/></button>}</div>)}</div></>}
            {adminTab==="leadership" && can("manageLeadership") && <><AdminTitle title="Leadership Profiles" desc="Founder is the Owner. Add public leadership profiles for Founder, Co-Founder, Higher Admin and Admin."/><form className="admin-form-grid" onSubmit={async e=>{e.preventDefault();try{await addDoc(collection(db,"leadership"),{...memberForm,rating:Number(memberForm.rating),createdAt:serverTimestamp()});setMemberForm({name:"",position:"Co-Founder",description:"",rating:5,photoUrl:"",socialUrl:"",active:true});notify("Leadership profile added.");}catch(err){notify("Could not save profile: "+err.message);}}}><input required placeholder="Member name" value={memberForm.name} onChange={e=>setMemberForm({...memberForm,name:e.target.value})}/><select value={memberForm.position} onChange={e=>setMemberForm({...memberForm,position:e.target.value})}>{LEADERSHIP_POSITIONS.map(p=><option key={p}>{p}</option>)}</select><input className="span-two" placeholder="Profile picture URL (optional)" value={memberForm.photoUrl} onChange={e=>setMemberForm({...memberForm,photoUrl:e.target.value})}/><textarea className="span-two" placeholder="Short description" value={memberForm.description} onChange={e=>setMemberForm({...memberForm,description:e.target.value})}/><input type="number" min="0" max="5" value={memberForm.rating} onChange={e=>setMemberForm({...memberForm,rating:e.target.value})} placeholder="Star rating"/><input placeholder="Social link (optional)" value={memberForm.socialUrl} onChange={e=>setMemberForm({...memberForm,socialUrl:e.target.value})}/><label className="check-label"><input type="checkbox" checked={memberForm.active} onChange={e=>setMemberForm({...memberForm,active:e.target.checked})}/> Active profile</label><button className="btn primary"><Plus size={16}/> Add Member</button></form><div className="manage-list">{leadership.map(m=><div key={m.id}><span><Star size={15}/> {m.name} — {m.position}</span><button className="icon-btn" onClick={async()=>{const name=window.prompt("Member name",m.name||"");if(name===null)return;const position=window.prompt("Position: Founder, Co-Founder, Higher Admin, Admin",m.position||"Founder");if(!position||!LEADERSHIP_POSITIONS.includes(position))return notify("Invalid position.");const description=window.prompt("Short description",m.description||"");if(description===null)return;const photoUrl=window.prompt("Profile picture URL",m.photoUrl||"");if(photoUrl===null)return;const socialUrl=window.prompt("Optional social link",m.socialUrl||"");if(socialUrl===null)return;const rating=Number(window.prompt("Star rating (0–5)",String(m.rating??5)));if(!Number.isFinite(rating)||rating<0||rating>5)return notify("Rating must be between 0 and 5.");const active=window.confirm("Keep this profile active? Press Cancel to set Inactive.");try{await updateDoc(doc(db,"leadership",m.id),{name,position,description,photoUrl,socialUrl,rating,active});notify("Member profile updated.");}catch(err){notify(err.message);}}}>Edit</button><button className="icon-btn danger" onClick={()=>removeItem("leadership",m.id)}><Trash2 size={16}/></button></div>)}</div></>}
            {adminTab==="staff" && canManageStaff && <><AdminTitle title="Staff Access Control" desc={isOwner ? "Owner control: create, promote, change or remove any admin role. Only you can appoint or remove a Co-Founder." : "Co-Founder control: assign permissions and manage Higher Admins, Admins and Staff. Co-Founder status is Owner-only."}/><form className="admin-form-grid" onSubmit={async e=>{e.preventDefault();if(!staffForm.uid.trim())return notify("Enter the Firebase Auth UID.");try{const targetUid=staffForm.uid.trim();if(targetUid===OWNER_UID)return notify("The Owner account is protected.");const existing=adminMembers.find(m=>m.id===targetUid);if(existing?.role==="coFounder" && !isOwner)return notify("Only the Owner can change the Co-Founder account.");if(staffForm.position==="Co-Founder" && !isOwner)return notify("Only the Owner can appoint a Co-Founder.");const roleMap={"Co-Founder":"coFounder","Higher Admin":"higherAdmin","Admin":"admin","Staff":"staff"};const role=roleMap[staffForm.position] || "admin";const staffData={name:staffForm.name.trim(),role,position:staffForm.position,permissions:staffForm.permissions,enabled:staffForm.enabled,updatedAt:serverTimestamp()};if(!existing)staffData.createdAt=serverTimestamp();await setDoc(doc(db,"admins",targetUid),staffData,{merge:true});setStaffForm({uid:"",name:"",position:"Admin",permissions:[],enabled:true});notify("Access saved successfully.");}catch(err){notify("Could not save access: "+err.message);}}}><input required placeholder="Firebase Auth UID" value={staffForm.uid} onChange={e=>setStaffForm({...staffForm,uid:e.target.value})}/><input placeholder="Staff display name (optional)" value={staffForm.name} onChange={e=>setStaffForm({...staffForm,name:e.target.value})}/><select value={staffForm.position} onChange={e=>setStaffForm({...staffForm,position:e.target.value})}><option>Admin</option><option>Higher Admin</option><option>Staff</option>{isOwner && <option>Co-Founder</option>}</select><div className="permission-grid span-two">{STAFF_PERMISSIONS.map(([key,label])=><label className="check-label" key={key}><input type="checkbox" checked={staffForm.permissions.includes(key)} onChange={e=>setStaffForm(f=>({...f,permissions:e.target.checked?[...f.permissions,key]:f.permissions.filter(p=>p!==key)}))}/>{label}</label>)}</div><label className="check-label"><input type="checkbox" checked={staffForm.enabled} onChange={e=>setStaffForm({...staffForm,enabled:e.target.checked})}/> Enable account</label><button className="btn primary">Save Staff Access</button></form><div className="manage-list">{adminMembers.filter(m=>m.id!==OWNER_UID && (isOwner || m.role!=="coFounder")).map(m=><div key={m.id}><span><ShieldCheck size={15}/> {m.name||m.id} — {m.position||m.role||"staff"} {m.enabled===false?"(Disabled)":"(Active)"}</span><button className="icon-btn" onClick={async()=>{const enabled=m.enabled===false;try{await updateDoc(doc(db,"admins",m.id),{enabled,updatedAt:serverTimestamp()});notify(enabled?"Account enabled.":"Account disabled.");}catch(err){notify(err.message);}}}>{m.enabled===false?"Enable":"Disable"}</button>{isOwner&&<button className="icon-btn" onClick={()=>{setStaffForm({uid:m.id,name:m.name||"",position:m.position||"Admin",permissions:Array.isArray(m.permissions)?m.permissions:[],enabled:m.enabled!==false});notify("Account loaded into the form. Edit and save to apply changes.");}}>Edit</button>}{isOwner&&<button className="icon-btn danger" onClick={()=>removeItem("admins",m.id)}><Trash2 size={16}/></button>}</div>)}</div><p className="tiny-note">Founder/Owner has final control. Co-Founder receives full dashboard access and can manage Higher Admin, Admin and Staff accounts. Only the Owner can appoint or remove a Co-Founder; the Owner account is protected.</p></>}
            {adminTab==="settings" && canManageStaff && <><AdminTitle title="Website Settings" desc="Manage existing streaming and interview destinations."/><form className="admin-settings" onSubmit={saveSettings}><label>Discord Interview URL<input value={editSettings.interviewUrl} onChange={e=>setEditSettings({...editSettings,interviewUrl:e.target.value})}/></label><label>YouTube Channel / Live URL<input value={editSettings.liveYoutube} onChange={e=>setEditSettings({...editSettings,liveYoutube:e.target.value})}/></label><label>Facebook Live URL<input value={editSettings.liveFacebook} onChange={e=>setEditSettings({...editSettings,liveFacebook:e.target.value})}/></label><label>Twitch URL<input value={editSettings.liveTwitch} onChange={e=>setEditSettings({...editSettings,liveTwitch:e.target.value})}/></label><label>Application notification email<input type="email" value={editSettings.applicationEmail} onChange={e=>setEditSettings({...editSettings,applicationEmail:e.target.value})}/></label><button className="btn primary">Save Settings <CheckCircle2 size={16}/></button></form></>}
            
{adminTab==="music" && canManageStaff && <>
  <AdminTitle
    title="ANTOR RIFT Music Manager"
    desc="Add direct MP3/audio links, manage your playlist and choose the default song."
  />

  <form className="admin-form-grid" onSubmit={addMusicTrack}>
    <input
      required
      placeholder="Song Title"
      value={musicForm.title}
      onChange={e=>setMusicForm({...musicForm,title:e.target.value})}
    />

    <input
      placeholder="Artist Name"
      value={musicForm.artist}
      onChange={e=>setMusicForm({...musicForm,artist:e.target.value})}
    />

    <input
      required
      className="span-two"
      type="text"
      placeholder="Audio path or direct MP3 URL (/music/song.mp3 or https://...)"
      value={musicForm.audioUrl}
      onChange={e=>setMusicForm({...musicForm,audioUrl:e.target.value})}
    />

    <button className="btn primary" type="submit">
      <Plus size={16}/> Add Music
    </button>
  </form>

  <AdminTitle
    title="Music Playlist"
    desc={`${musicTracks.length} songs available`}
  />

  <div className="manage-list">
    {musicTracks.length === 0
      ? <Empty text="No music tracks added yet."/>
      : musicTracks.map(track=>
        <div key={track.id}>
          <span>
            <Activity size={16}/>
            {track.title} — {track.artist || "ANTOR RIFT"}
            {settings.musicDefaultTrackId === track.id && " ★ DEFAULT"}
          </span>

          <button
            className="icon-btn"
            onClick={()=>setDefaultMusic(track.id)}
          >
            Set Default
          </button>

          <button
            className="icon-btn danger"
            onClick={()=>deleteMusicTrack(track.id)}
          >
            <Trash2 size={16}/>
          </button>
        </div>
      )
    }
  </div>
</>}

            {adminTab==="maintenance" && isOwner && <><AdminTitle title="Owner-only Maintenance Mode" desc="When enabled, visitors will see the maintenance screen. The Owner account can still access the website and dashboard."/><form className="admin-settings" onSubmit={saveMaintenance}><label className="check-label"><input type="checkbox" checked={editMaintenance.enabled} onChange={e=>setEditMaintenance({...editMaintenance,enabled:e.target.checked})}/> Enable Maintenance Mode</label><label>Visitor message<textarea rows="4" value={editMaintenance.message} onChange={e=>setEditMaintenance({...editMaintenance,message:e.target.value})}/></label><label>Expected return message<input value={editMaintenance.expectedTime} onChange={e=>setEditMaintenance({...editMaintenance,expectedTime:e.target.value})}/></label><button className="btn primary">Save Maintenance Settings <CheckCircle2 size={16}/></button><p className="tiny-note">Only the Owner can enable, disable or edit this mode. Co-Founder and other staff accounts do not bypass the maintenance screen.</p></form></>}
          </div></div>}
      </PageIntro>}
    </main>
    <footer className="footer"><div className="footer-main"><div className="footer-brand"><img src="/images/antor-rift-logo.jpg" alt=""/><div><b>ANTOR <span>RIFT</span></b><small>PLAY • FIGHT • DOMINATE</small></div></div><p>One universe. Every game. One community.</p><div className="footer-links">{socials.map(({label,href,Icon})=><a key={label} href={href} target="_blank" rel="noreferrer"><Icon size={17}/>{label}</a>)}<button onClick={()=>go("admin")}><ShieldCheck size={17}/> Admin</button></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} ANTOR RIFT. All rights reserved.</span><span>FOUNDER &amp; DEVELOPED BY S.H ANTOR</span></div></footer>
  </div>;
}


function PlayerUtilityBar({ tracks, defaultTrackId }) {
  const [now, setNow] = useState(new Date());
  const [weather, setWeather] = useState(null);
  const [weatherError, setWeatherError] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    const loadWeather = async () => {
      try {
        const response = await fetch("https://api.open-meteo.com/v1/forecast?latitude=26.105&longitude=88.721&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&timezone=Asia%2FDhaka");
        if (!response.ok) throw new Error("Weather service unavailable");
        const data = await response.json();
        if (active) { setWeather(data); setWeatherError(false); }
      } catch { if (active) setWeatherError(true); }
    };
    loadWeather();
    const refresh = window.setInterval(loadWeather, 10 * 60 * 1000);
    return () => { active = false; window.clearInterval(refresh); };
  }, []);

  const weatherLabel = code => code === 0 ? "Clear sky" : code <= 3 ? "Partly cloudy" : code <= 48 ? "Fog" : code <= 67 ? "Rain" : code <= 77 ? "Snow" : code <= 82 ? "Rain showers" : code <= 99 ? "Thunderstorm" : "Current conditions";
  const dateText = now.toLocaleDateString("en-GB", { weekday:"short", day:"2-digit", month:"short", timeZone:"Asia/Dhaka" });
  const timeText = now.toLocaleTimeString("en-GB", { hour:"2-digit", minute:"2-digit", second:"2-digit", hour12:false, timeZone:"Asia/Dhaka" });

  return (
    <div className="player-utility-row">
      <aside className="player-side-card player-clock-card" aria-label="Bangladesh local time">
        <small><Clock3 size={13}/> BANGLADESH TIME</small>
        <strong>{timeText}</strong>
        <span>{dateText} · UTC+6</span>
      </aside>
      <MusicPlayer tracks={tracks} defaultTrackId={defaultTrackId} />
      <aside className="player-side-card player-weather-card" aria-label="Debiganj current weather">
        <small><Globe2 size={13}/> WEATHER · DEBIGANJ</small>
        <strong>{weather ? `${Math.round(weather.current.temperature_2m)}°C` : weatherError ? "Unavailable" : "Loading…"}</strong>
        <span>{weather ? `${weatherLabel(weather.current.weather_code)} · Humidity ${Math.round(weather.current.relative_humidity_2m)}%` : weatherError ? "Check your connection" : "Current conditions"}</span>
      </aside>
    </div>
  );
}
function AIChat(){
 const [messages,setMessages]=useState([{role:"assistant",content:"Hello! I’m Antor AI. কী জানতে চাও? এখানে লিখো—আমি সাহায্য করব।"}]);
 const [prompt,setPrompt]=useState(""); const [busy,setBusy]=useState(false);
 async function send(e){e.preventDefault();const q=prompt.trim();if(!q||busy)return;setMessages(m=>[...m,{role:"user",content:q}]);setPrompt("");setBusy(true);try{const r=await fetch("/.netlify/functions/ai",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:[...messages.slice(-8),{role:"user",content:q}]})});const d=await r.json();if(!r.ok)throw new Error(d.error||"AI service unavailable");setMessages(m=>[...m,{role:"assistant",content:d.reply}]);}catch(err){setMessages(m=>[...m,{role:"assistant",content:"AI service is not connected yet. Netlify-তে OPENAI_API_KEY environment variable যোগ করে redeploy করো।"}]);}finally{setBusy(false)}}
 return <section className="hub-panel ai-chat-panel"><div className="ai-chat-heading"><span className="ai-avatar">AR</span><div><h3>ANTOR AI ASSISTANT</h3><small>Powered by OpenAI · Inside ANTOR RIFT</small></div></div><div className="ai-messages">{messages.map((m,i)=><div key={i} className={`ai-message ${m.role}`}>{m.content}</div>)}{busy&&<div className="ai-message assistant">Antor AI is thinking…</div>}</div><form className="ai-chat-form" onSubmit={send}><input value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Ask Antor AI anything…"/><button className="btn primary" disabled={busy||!prompt.trim()}>Send <Send size={15}/></button></form></section>
}

function SuperAppCenter({games,news,onOpenGame}) {
  const [tab,setTab]=useState("dashboard");
  const [weather,setWeather]=useState(null);
  const [weatherError,setWeatherError]=useState("");
  const [tasks,setTasks]=useState(()=>{try{return JSON.parse(localStorage.getItem("ar_tasks")||"[]")}catch{return []}});
  const [notes,setNotes]=useState(()=>localStorage.getItem("ar_notes")||"");
  const [task,setTask]=useState("");
  const [date,setDate]=useState("");
  const [queryText,setQueryText]=useState("");
    const [reminder,setReminder]=useState("");
  useEffect(()=>{localStorage.setItem("ar_tasks",JSON.stringify(tasks))},[tasks]);
  useEffect(()=>{localStorage.setItem("ar_notes",notes)},[notes]);
  useEffect(()=>{let alive=true;fetch("https://api.open-meteo.com/v1/forecast?latitude=26.105&longitude=88.721&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=Asia%2FDhaka").then(r=>{if(!r.ok)throw Error("Weather service unavailable");return r.json()}).then(d=>{if(alive)setWeather(d)}).catch(e=>{if(alive)setWeatherError(e.message)});return()=>{alive=false}},[]);
  const weatherLabel = code => code===0?"Clear sky":code<=3?"Partly cloudy":code<=48?"Fog":code<=67?"Rain":code<=77?"Snow":code<=82?"Rain showers":code<=99?"Thunderstorm":"Current conditions";
  const results=[...games.map(x=>({title:x.name,detail:x.genre||x.type||"Game",kind:"Game",action:()=>onOpenGame("games")})),...news.map(x=>({title:x.title,detail:x.body||"Announcement",kind:"Update",action:()=>onOpenGame("updates")}))].filter(x=>(x.title+" "+x.detail).toLowerCase().includes(queryText.toLowerCase()));
  function addTask(e){e.preventDefault();if(!task.trim())return;setTasks(v=>[{id:Date.now(),text:task.trim(),date,done:false},...v]);setTask("");setDate("")}
  return <PageIntro eyebrow="ANTOR RIFT DIGITAL HUB" title={<>YOUR <span>SUPER APP.</span></>}>
    <div className="hub-tabs">{[["dashboard","Dashboard"],["planner","Planner & Notes"],["search","Search"],["services","AI & Calendar"]].map(([id,label])=><button key={id} className={tab===id?"active":""} onClick={()=>setTab(id)}>{label}</button>)}</div>
    {tab==="dashboard"&&<><div className="hub-welcome"><div><span className="eyebrow">WELCOME TO YOUR DIGITAL SPACE</span><h2>Everything you need.<br/><span>One universe.</span></h2><p>Gaming, daily tools, planning and useful online services in one place.</p></div><img src="/images/antor-founder.webp" alt="ANTOR RIFT founder"/></div><div className="hub-grid"><button onClick={()=>setTab("services")}><b>✨ AI Assistant</b><span>Ask Antor AI directly on this website</span></button><button onClick={()=>setTab("services")}><b>📅 Google Calendar</b><span>Calendar embedded inside this website</span></button><button onClick={()=>setTab("search")}><b>🔎 Universal Search</b><span>Find games and announcements</span></button><button onClick={()=>onOpenGame("downloads")}><b>⬇️ Download Center</b><span>Download Antor Rift files</span></button></div></>}
    
    {tab==="planner"&&<div className="hub-two"><section className="hub-panel"><h3>📅 Task Planner</h3><form onSubmit={addTask}><input value={task} onChange={e=>setTask(e.target.value)} placeholder="What do you need to do?" required/><input type="date" value={date} onChange={e=>setDate(e.target.value)}/><button className="btn primary">Add Task</button></form><div className="hub-task-list">{tasks.length?tasks.map(t=><label key={t.id} className={t.done?"done":""}><input type="checkbox" checked={t.done} onChange={()=>setTasks(v=>v.map(x=>x.id===t.id?{...x,done:!x.done}:x))}/><span>{t.text}<small>{t.date||"No date"}</small></span><button type="button" onClick={()=>setTasks(v=>v.filter(x=>x.id!==t.id))}>×</button></label>):<p>No tasks yet.</p>}</div></section><section className="hub-panel"><h3>📝 Quick Notes</h3><textarea rows="10" value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Write your personal notes here…"/><small>Notes are saved in this browser on this device.</small></section></div>}
    {tab==="search"&&<section className="hub-panel"><h3>🔎 Search ANTOR RIFT</h3><input value={queryText} onChange={e=>setQueryText(e.target.value)} placeholder="Search games and announcements…"/><div className="hub-search-results">{queryText&&results.map((x,i)=><button key={i} onClick={x.action}><span>{x.kind}</span><b>{x.title}</b><small>{x.detail}</small></button>)}{queryText&&!results.length&&<p>No matching result found.</p>}</div></section>}
    {tab==="services"&&<div className="hub-service-stack"><AIChat/><section className="hub-panel calendar-panel"><h3>📅 Google Calendar</h3><p>Your calendar is displayed here without leaving ANTOR RIFT.</p><iframe title="Google Calendar" src="https://calendar.google.com/calendar/embed?src=primary&ctz=Asia%2FDhaka" frameBorder="0" scrolling="no"/></section><a className="hub-panel railway-link" href="https://eticket.railway.gov.bd/" target="_blank" rel="noreferrer"><b>🚆 Bangladesh Railway</b><span>Official e-ticket service</span></a></div>}
    <p className="hub-footnote">AI responses are generated through the secure ANTOR RIFT server function. Calendar is embedded inside this website.</p>
  </PageIntro>
}

function Feature({icon,number,title,body,onClick}) { return <button className="feature-card" onClick={onClick}><div className="feature-top"><span>{icon}</span><small>{number}</small></div><h3>{title}</h3><p>{body}</p><ArrowUpRight className="feature-arrow" size={18}/></button>; }
function GameCard({game,index}) { return <article className="game-card"><div className="game-card-top"><span className="game-emoji">{game.icon||"🎮"}</span><span className="game-index">GAME / {String(index+1).padStart(2,"0")}</span></div><h3>{game.name}</h3><p>{game.genre||game.description||"Gaming adventure"}</p><div className="game-card-bottom"><span className="game-type">{game.type||"PC"}</span>{game.application&&<span className="apply-open">APPLICATION OPEN</span>}</div>{game.url&&<a href={game.url} target="_blank" rel="noreferrer" className="card-link">Open game / community <ArrowUpRight size={15}/></a>}</article>; }
function PageIntro({eyebrow,title,children}) { return <section className="page-section"><div className="page-title"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><div className="title-line"></div></div>{children}</section>; }
function LiveCard({title,desc,href,icon}) { return <article className="live-card"><div>{icon}</div><h3>{title}</h3><p>{desc}</p>{href?<a className="btn ghost" href={href} target="_blank" rel="noreferrer">Open Channel <ArrowUpRight size={15}/></a>:<span className="coming-soon">LINK NOT ADDED YET</span>}</article>; }
function Metric({icon,label,value}) { return <div className="metric"><span>{icon}</span><small>{label}</small><b>{value}</b></div>; }
function AdminTitle({title,desc}) { return <div className="admin-title"><h3>{title}</h3><p>{desc}</p></div>; }
function Empty({text}) { return <div className="empty-state"><Sparkles/><p>{text}</p></div>; }

function MusicPlayer({ tracks = [], defaultTrackId = "" }) {
  const audioRef = useRef(null);
  const playableTracks = tracks.filter(track =>
    typeof track.audioUrl === "string" &&
    (/^https:\/\//i.test(track.audioUrl) || (track.audioUrl.startsWith("/") && !track.audioUrl.startsWith("//"))) &&
    !/youtube\.com|youtu\.be/i.test(track.audioUrl)
  );
  const [activeTrackId, setActiveTrackId] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.7);
  const [playerMessage, setPlayerMessage] = useState("Choose a song and press Play.");

  const activeTrack = playableTracks.find(track => track.id === activeTrackId);

  useEffect(() => {
    if (!playableTracks.length) {
      setActiveTrackId("");
      setIsPlaying(false);
      setPlayerMessage("No MP3/audio tracks available yet.");
      return;
    }
    if (defaultTrackId && playableTracks.some(track => track.id === defaultTrackId)) {
      setActiveTrackId(defaultTrackId);
    } else {
      setActiveTrackId(current => playableTracks.some(track => track.id === current) ? current : playableTracks[0].id);
    }
  }, [tracks, defaultTrackId]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    setIsPlaying(false);
    setPlayerMessage(activeTrack ? "Press Play to listen." : "Add an MP3/audio track in Music Manager.");
  }, [activeTrackId]);

  async function playMusic() {
    if (!audioRef.current || !activeTrack) {
      setPlayerMessage("No MP3/audio track available yet.");
      return;
    }
    try {
      await audioRef.current.play();
      setIsPlaying(true);
      setPlayerMessage("Now playing.");
    } catch (error) {
      setIsPlaying(false);
      setPlayerMessage("Could not play this audio link. Check that it is a direct MP3/audio URL.");
    }
  }

  function pauseMusic() {
    audioRef.current?.pause();
    setIsPlaying(false);
    setPlayerMessage("Music paused.");
  }

  function stopMusic() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsPlaying(false);
    setPlayerMessage("Music stopped.");
  }

  function changeTrack(direction) {
    if (!playableTracks.length) return;
    const currentIndex = playableTracks.findIndex(track => track.id === activeTrackId);
    const nextIndex = currentIndex < 0 ? 0 : (currentIndex + direction + playableTracks.length) % playableTracks.length;
    setActiveTrackId(playableTracks[nextIndex].id);
  }

  return (
    <section className={`ar-music-player ${isPlaying ? "is-playing" : ""}`}>
      <audio
        ref={audioRef}
        src={activeTrack?.audioUrl || undefined}
        preload="none"
        onEnded={() => changeTrack(1)}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onError={() => { setIsPlaying(false); setPlayerMessage("This audio link could not be played. Use a direct MP3/audio URL."); }}
      />

      <div
        className="ar-music-visual"
        aria-hidden="true"
        style={isPlaying ? {
          width: 96,
          minWidth: 96,
          height: 96,
          flex: "0 0 96px",
          borderRadius: "50%",
          overflow: "hidden",
          padding: 0,
          boxSizing: "border-box",
          border: "2px solid rgba(0, 217, 255, .72)",
          background: "radial-gradient(circle, rgba(28, 18, 52, .98), rgba(5, 8, 20, .98))",
          boxShadow: "0 0 18px rgba(0, 217, 255, .24), 0 0 24px rgba(177, 70, 255, .2)"
        } : undefined}
      >
        {isPlaying ? (
          // Keep this as a direct animated GIF <img>; CSS clips it into a circular sticker.
          <img
            className="ar-music-gif"
            src="https://raw.githubusercontent.com/sajalhossen333079/sajalhossen333079.github.io/main/antor_rift.gif"
            alt=""
            width="96"
            height="96"
            decoding="async"
            style={{
              display: "block",
              width: 96,
              height: 96,
              maxWidth: "none",
              borderRadius: "50%",
              objectFit: "cover",
              objectPosition: "center",
              overflow: "hidden",
              padding: 4,
              boxSizing: "border-box",
              background: "transparent",
              filter: "drop-shadow(0 0 9px rgba(0, 217, 255, .42))"
            }}
          />
        ) : (
          <>
            <span></span><span></span><span></span><span></span><span></span>
          </>
        )}
      </div>

      <div className="ar-music-info">
        <small>ANTOR RIFT MUSIC</small>
        <strong>{activeTrack?.title || "No Song Selected"}</strong>
        <span>{activeTrack?.artist || "Your Gaming Universe"}</span>
        <small>{playerMessage}</small>
      </div>

      <div className="ar-music-controls">
        <button type="button" onClick={() => changeTrack(-1)} disabled={!playableTracks.length} aria-label="Previous song">⏮</button>
        <button type="button" onClick={isPlaying ? pauseMusic : playMusic} disabled={!activeTrack} aria-label={isPlaying ? "Pause" : "Play"}>
          {isPlaying ? "Ⅱ" : "▶"}
        </button>
        <button type="button" onClick={stopMusic} disabled={!activeTrack} aria-label="Stop">■</button>
        <button type="button" onClick={() => changeTrack(1)} disabled={!playableTracks.length} aria-label="Next song">⏭</button>
      </div>

      <div className="ar-music-volume">
        <span>🔊</span>
        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={volume}
          onChange={e => setVolume(Number(e.target.value))}
          aria-label="Music volume"
        />
      </div>
    </section>
  );
}

createRoot(document.getElementById("root")).render(<App />);
