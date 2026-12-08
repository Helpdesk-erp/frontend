import { useEffect, useRef, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Link as RouterLink } from 'react-router'
import {
  Accordion, AccordionDetails, AccordionSummary, Alert, Avatar, Box, Button, Card, Chip, CircularProgress,
  IconButton, MenuItem, Stack, TextField, Tooltip, Typography,
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesomeOutlined'
import DeleteSweepIcon from '@mui/icons-material/DeleteSweepOutlined'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import SendIcon from '@mui/icons-material/SendOutlined'
import { api } from '../api/cliente.js'
import { tienePermiso, useSesion } from '../auth/sesion.js'
import { ChipPaquete } from '../componentes/Chips.jsx'
import Encabezado from '../componentes/Encabezado.jsx'
import { PAQUETES } from '../utilidades/formato.js'

const MAXIMO = 600

const EJEMPLOS = {
  cliente: [
    'No puedo entrar al POS desde el computador, pero desde el celular sí',
    'El inventario del sistema no cuadra con lo que contamos en la bodega',
  ],
  empleado: [
    'Un cliente escribe su clave en el POS y la página lo devuelve al inicio de sesión',
    '¿Cómo se resolvió antes una diferencia de inventario entre bodegas?',
  ],
}

/** Artículo en el que se basó la respuesta, con los pasos completos para revisarlos. */
function Fuente({ articulo }) {
  return (
    <Accordion disableGutters variant="outlined" sx={{ '&:not(:last-of-type)': { borderBottom: 0 } }}>
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ alignItems: { sm: 'center' }, pr: 1 }}>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>{articulo.id}</Typography>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{articulo.titulo}</Typography>
          <Box><ChipPaquete paquete={articulo.paquete} /></Box>
        </Stack>
      </AccordionSummary>
      <AccordionDetails>
        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1.5 }}>{articulo.problema}</Typography>
        <Typography variant="subtitle2">Pasos</Typography>
        <Box component="ol" sx={{ mt: 0.5, mb: 1.5, pl: 2.5 }}>
          {articulo.pasos.map((paso) => (
            <Typography key={paso} component="li" variant="body2" sx={{ mb: 0.5 }}>{paso}</Typography>
          ))}
        </Box>
        <Typography variant="subtitle2">Solución</Typography>
        <Typography variant="body2">{articulo.solucion}</Typography>
      </AccordionDetails>
    </Accordion>
  )
}

function Mensaje({ mensaje, puedeAbrirTicket }) {
  if (mensaje.rol === 'usuario') {
    return (
      <Box sx={{ alignSelf: 'flex-end', maxWidth: { xs: '90%', md: '75%' } }}>
        <Box sx={{ px: 2, py: 1.25, borderRadius: 3, borderBottomRightRadius: 4, bgcolor: 'primary.main', color: 'primary.contrastText' }}>
          <Typography variant="body2" sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{mensaje.texto}</Typography>
        </Box>
      </Box>
    )
  }
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start', maxWidth: { xs: '100%', md: '90%' } }}>
      <Avatar sx={{ width: 32, height: 32, bgcolor: 'action.selected', color: 'primary.main' }}>
        <AutoAwesomeIcon fontSize="small" />
      </Avatar>
      <Stack spacing={1.5} sx={{ minWidth: 0, flexGrow: 1 }}>
        {mensaje.error ? (
          <Alert severity="error">{mensaje.texto}</Alert>
        ) : (
          <Typography variant="body2" sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere', pt: 0.5 }}>{mensaje.texto}</Typography>
        )}
        {mensaje.fuentes?.length > 0 && (
          <Box>
            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
              {mensaje.fuentes.length === 1 ? 'Artículo consultado' : 'Artículos consultados'}
            </Typography>
            {mensaje.fuentes.map((articulo) => <Fuente key={articulo.id} articulo={articulo} />)}
          </Box>
        )}
        {mensaje.sugerirTicket && puedeAbrirTicket && (
          <Box>
            <Button component={RouterLink} to="/tickets/nuevo" size="small" variant="outlined" startIcon={<AddIcon />}>
              Abrir un ticket
            </Button>
          </Box>
        )}
      </Stack>
    </Stack>
  )
}

/**
 * Chat sobre la base de conocimiento. El backend busca los artículos con el
 * índice de texto y el modelo de Groq redacta la respuesta solo con ellos.
 */
export default function Asistente() {
  const { usuario } = useSesion()
  const esCliente = usuario.rol === 'cliente'
  const puedeAbrirTicket = tienePermiso(usuario, 'tickets:crear')
  const [mensajes, setMensajes] = useState([])
  const [texto, setTexto] = useState('')
  const [paquete, setPaquete] = useState('')
  const final = useRef(null)

  const preguntar = useMutation({
    mutationFn: (cuerpo) => api('/asistente/preguntas', { metodo: 'POST', cuerpo }),
    onSuccess: (r) => setMensajes((m) => [...m, {
      rol: 'asistente', texto: r.respuesta, fuentes: r.fuentes, sugerirTicket: r.sugerir_ticket,
    }]),
    onError: (e) => setMensajes((m) => [...m, { rol: 'asistente', texto: e.message, error: true }]),
  })

  useEffect(() => {
    final.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [mensajes, preguntar.isPending])

  const enviar = (pregunta = texto) => {
    const limpia = pregunta.trim()
    if (!limpia || preguntar.isPending) return
    // Los últimos mensajes van como contexto para preguntas de seguimiento ("¿y si sigue igual?")
    const historial = mensajes.filter((m) => !m.error).slice(-6).map((m) => ({ rol: m.rol, texto: m.texto.slice(0, 3000) }))
    setMensajes((m) => [...m, { rol: 'usuario', texto: limpia }])
    setTexto('')
    preguntar.mutate({ pregunta: limpia, historial, ...(paquete && { paquete }) })
  }

  const ejemplos = EJEMPLOS[esCliente ? 'cliente' : 'empleado']

  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ justifyContent: 'space-between', alignItems: { sm: 'flex-end' } }}>
        <Encabezado
          titulo="Asistente"
          subtitulo={esCliente
            ? 'Describa el problema con sus palabras. El asistente responde con las soluciones que soporte ya documentó.'
            : 'Pregunte por un caso y el asistente busca cómo se resolvieron casos parecidos en la base de conocimiento.'}
        />
        <Stack direction="row" spacing={1} sx={{ flexShrink: 0, alignItems: 'center' }}>
          <TextField select size="small" label="Paquete" value={paquete} onChange={(e) => setPaquete(e.target.value)} sx={{ minWidth: 180 }}>
            <MenuItem value="">Todos</MenuItem>
            {Object.entries(PAQUETES).map(([codigo, nombre]) => <MenuItem key={codigo} value={codigo}>{nombre}</MenuItem>)}
          </TextField>
          <Tooltip title="Nueva conversación">
            <span>
              <IconButton onClick={() => setMensajes([])} disabled={mensajes.length === 0 || preguntar.isPending} aria-label="Nueva conversación">
                <DeleteSweepIcon />
              </IconButton>
            </span>
          </Tooltip>
        </Stack>
      </Stack>

      <Card sx={{ display: 'flex', flexDirection: 'column', minHeight: { xs: 420, md: 'calc(100vh - 260px)' } }}>
        <Stack spacing={2.5} sx={{ flexGrow: 1, p: { xs: 2, sm: 3 }, overflowY: 'auto' }}>
          {mensajes.length === 0 ? (
            <Stack spacing={2} sx={{ m: 'auto', maxWidth: 520, textAlign: 'center', alignItems: 'center', py: 4 }}>
              <Avatar sx={{ width: 48, height: 48, bgcolor: 'action.selected', color: 'primary.main' }}>
                <AutoAwesomeIcon />
              </Avatar>
              <Typography variant="h6" component="h2">¿En qué le ayudo?</Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                Las respuestas salen de la base de conocimiento y citan el artículo usado. Revise los pasos antes de aplicarlos.
              </Typography>
              <Stack spacing={1} sx={{ width: '100%' }}>
                {ejemplos.map((ejemplo) => (
                  <Chip
                    key={ejemplo}
                    label={ejemplo}
                    variant="outlined"
                    onClick={() => enviar(ejemplo)}
                    sx={{ height: 'auto', py: 1, '& .MuiChip-label': { whiteSpace: 'normal' } }}
                  />
                ))}
              </Stack>
            </Stack>
          ) : (
            mensajes.map((mensaje, i) => <Mensaje key={i} mensaje={mensaje} puedeAbrirTicket={puedeAbrirTicket} />)
          )}
          {preguntar.isPending && (
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', color: 'text.secondary' }}>
              <CircularProgress size={18} />
              <Typography variant="body2">Buscando en la base de conocimiento…</Typography>
            </Stack>
          )}
          <div ref={final} />
        </Stack>

        <Box
          component="form"
          onSubmit={(e) => { e.preventDefault(); enviar() }}
          sx={{ display: 'flex', gap: 1, alignItems: 'flex-end', p: { xs: 1.5, sm: 2 }, borderTop: 1, borderColor: 'divider' }}
        >
          <TextField
            fullWidth
            multiline
            maxRows={5}
            size="small"
            placeholder="Escriba su pregunta"
            value={texto}
            onChange={(e) => setTexto(e.target.value.slice(0, MAXIMO))}
            onKeyDown={(e) => {
              // Enter envía; Mayús + Enter hace un salto de línea
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                enviar()
              }
            }}
            helperText={texto.length > MAXIMO - 100 ? `${texto.length} de ${MAXIMO} caracteres` : ' '}
            slotProps={{ htmlInput: { 'aria-label': 'Pregunta para el asistente' } }}
          />
          <IconButton type="submit" color="primary" disabled={!texto.trim() || preguntar.isPending} aria-label="Enviar pregunta" sx={{ mb: 3 }}>
            <SendIcon />
          </IconButton>
        </Box>
      </Card>
    </Stack>
  )
}
