# Automatizaciones y Mejoras

Índice de sistemas automatizados del Vault.

---

## Sistemas activos

| Sistema | Docs | Estado |
|---|---|---|
| Agenda Personal (popup + notify + watcher) | [[Agenda/Agenda Personal]] | ✅ Activo |
| Sincronización Google Calendar bidireccional | [[Agenda/GCal Sync]] | ✅ Activo |

---

## Ubicaciones clave

| Recurso | Ruta |
|---|---|
| Vault | `C:\Users\fmaciaal\OneDrive - NTT DATA EMEAL\Documentos\Fran Vault\` |
| Scripts de agenda | `<Vault>\AGENDA\` |
| Skills Claude Code | `C:\Users\fmaciaal\.claude\skills\` |
| Token GCal (privado) | `<Vault>\AGENDA\gcal-token.json` |

---

## Resumen del sistema de Agenda

```
Task Scheduler
├── AgendaFran-DailyNotify  (08:00)  → toast resumen del día
├── AgendaFran-DailyPopup   (08:00)  → popup 7 días en monitor central
└── AgendaFran-Watch        (c/5min) → popup automático 20min antes de evento

AGENDA/*.md  ←→  gcal-sync.ps1  ←→  Google Calendar
               (pull+push, OAuth2,
                colores, multi-cal,
                borrado huérfanos)
```

Scripts PowerShell puros — no consumen tokens Claude ni API calls en ejecución automática.
