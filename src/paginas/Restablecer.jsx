import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useQuery } from '@tanstack/react-query'
import { Link as RouterLink, useNavigate } from 'react-router'
import { Alert, Box, Button, CircularProgress, Link, Stack, Typography } from '@mui/material'
import { api } from '../api/cliente.js'
import BotonTema from '../componentes/BotonTema.jsx'
import CampoTexto from '../componentes/CampoTexto.jsx'
import PanelMarca from '../componentes/PanelMarca.jsx'
import { aplicarErrores } from '../utilidades/formularios.js'

const CLAVE = /^(?=.*[A-Za-z])(?=.*[0-9]).+$/

/**
 * Página del enlace que llega por correo: /restablecer#token. El token va
 * después del # para que el navegador no lo mande al servidor ni quede en los
 * registros de acceso. Se lee una vez y se quita de la barra de direcciones.
 */
export default function Restablecer() {
  const navegar = useNavigate()
  const [token] = useState(() => window.location.hash.slice(1))
  const [errorServidor, setErrorServidor] = useState(null)
  const { control, handleSubmit, setError, getValues, formState: { isSubmitting } } = useForm({
    defaultValues: { password: '', confirmar: '' },
  })

  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(window.history.state, '', window.location.pathname)
    }
  }, [])

  const { data: enlace, isPending, error } = useQuery({
    queryKey: ['restablecimiento', token],
    queryFn: () => api('/auth/restablecimiento/validacion', { metodo: 'POST', cuerpo: { token } }),
    enabled: Boolean(token),
    retry: false,
    staleTime: Infinity,
  })

  const enviar = async ({ password }) => {
    setErrorServidor(null)
    try {
      await api('/auth/restablecimiento', { metodo: 'POST', cuerpo: { token, password } })
      navegar('/login', { replace: true, state: { mensaje: 'Su contraseña quedó cambiada. Inicie sesión con la nueva.' } })
    } catch (e) {
      setErrorServidor(aplicarErrores(e, setError))
    }
  }

  let contenido
  if (!token) {
    contenido = <EnlaceInvalido mensaje="Este enlace está incompleto. Ábralo directamente desde el correo o pida uno nuevo." />
  } else if (isPending) {
    contenido = <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress aria-label="Revisando el enlace" /></Box>
  } else if (error) {
    contenido = <EnlaceInvalido mensaje={error.message} />
  } else if (!enlace.valido) {
    contenido = <EnlaceInvalido mensaje={enlace.mensaje} />
  } else {
    contenido = (
      <Stack spacing={2}>
        <Typography sx={{ color: 'text.secondary' }}>
          Cuenta <strong>{enlace.usuario}</strong>. Al guardar se cierran las sesiones abiertas en otros equipos.
        </Typography>
        {errorServidor && <Alert severity="error">{errorServidor}</Alert>}
        {/* Campo oculto para que el gestor de contraseñas del navegador sepa a qué cuenta pertenece */}
        <input type="text" name="username" autoComplete="username" value={enlace.usuario} readOnly hidden />
        <CampoTexto
          control={control}
          name="password"
          label="Contraseña nueva"
          type="password"
          autoComplete="new-password"
          autoFocus
          helperText="Mínimo 8 caracteres, con letras y números"
          rules={{
            required: 'Escriba la contraseña nueva',
            minLength: { value: 8, message: 'Mínimo 8 caracteres' },
            maxLength: { value: 72, message: 'Máximo 72 caracteres' },
            pattern: { value: CLAVE, message: 'Debe tener letras y números' },
          }}
        />
        <CampoTexto
          control={control}
          name="confirmar"
          label="Repita la contraseña"
          type="password"
          autoComplete="new-password"
          rules={{ validate: (valor) => valor === getValues('password') || 'Las contraseñas no coinciden' }}
        />
        <Button type="submit" variant="contained" size="large" loading={isSubmitting}>
          Guardar contraseña
        </Button>
      </Stack>
    )
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
      <PanelMarca />
      <Box sx={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', px: 2, py: 6 }}>
        <BotonTema sx={{ position: 'absolute', top: 12, right: 12 }} />
        <Box component="form" noValidate onSubmit={handleSubmit(enviar)} sx={{ width: '100%', maxWidth: 400 }}>
          <Typography variant="h4" component="h1" sx={{ mb: 2 }}>Crear contraseña nueva</Typography>
          {contenido}
        </Box>
      </Box>
    </Box>
  )
}

function EnlaceInvalido({ mensaje }) {
  return (
    <Stack spacing={2}>
      <Alert severity="warning">{mensaje}</Alert>
      <Button component={RouterLink} to="/recuperar" variant="contained" size="large">Pedir un enlace nuevo</Button>
      <Typography variant="body2" sx={{ textAlign: 'center' }}>
        <Link component={RouterLink} to="/login">Volver a iniciar sesión</Link>
      </Typography>
    </Stack>
  )
}
