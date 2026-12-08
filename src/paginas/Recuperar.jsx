import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link as RouterLink } from 'react-router'
import { Alert, Box, Button, Link, Stack, Typography } from '@mui/material'
import { api } from '../api/cliente.js'
import BotonTema from '../componentes/BotonTema.jsx'
import CampoTexto from '../componentes/CampoTexto.jsx'
import PanelMarca from '../componentes/PanelMarca.jsx'
import { aplicarErrores } from '../utilidades/formularios.js'

/**
 * "¿Olvidó su contraseña?". El backend responde lo mismo exista o no la cuenta,
 * así que la pantalla tampoco dice si el usuario o el correo están registrados.
 */
export default function Recuperar() {
  const [enviado, setEnviado] = useState(null)
  const [errorServidor, setErrorServidor] = useState(null)
  const { control, handleSubmit, setError, formState: { isSubmitting } } = useForm({ defaultValues: { usuario: '' } })

  const enviar = async ({ usuario }) => {
    setErrorServidor(null)
    try {
      const respuesta = await api('/auth/recuperacion', { metodo: 'POST', cuerpo: { usuario: usuario.trim() } })
      setEnviado(respuesta.mensaje)
    } catch (e) {
      setErrorServidor(aplicarErrores(e, setError))
    }
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
      <PanelMarca />
      <Box sx={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', px: 2, py: 6 }}>
        <BotonTema sx={{ position: 'absolute', top: 12, right: 12 }} />
        <Box component="form" noValidate onSubmit={handleSubmit(enviar)} sx={{ width: '100%', maxWidth: 400 }}>
          <Typography variant="h4" component="h1">Recuperar contraseña</Typography>
          <Typography sx={{ color: 'text.secondary', mt: 1, mb: 3 }}>
            Escriba su usuario o su correo. Le enviaremos un enlace para crear una contraseña nueva.
          </Typography>

          {enviado ? (
            <Stack spacing={2}>
              <Alert severity="success">{enviado}</Alert>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                El enlace sirve una sola vez y vence en 30 minutos. Si no le llega, revise que el correo de su cuenta
                esté bien escrito o pídale ayuda al administrador.
              </Typography>
              <Button component={RouterLink} to="/login" variant="contained" size="large">Volver a iniciar sesión</Button>
            </Stack>
          ) : (
            <Stack spacing={2}>
              {errorServidor && <Alert severity="error">{errorServidor}</Alert>}
              <CampoTexto
                control={control}
                name="usuario"
                label="Usuario o correo"
                autoComplete="username"
                autoFocus
                rules={{ required: 'Escriba su usuario o su correo', maxLength: { value: 120, message: 'Máximo 120 caracteres' } }}
              />
              <Button type="submit" variant="contained" size="large" loading={isSubmitting}>
                Enviar enlace
              </Button>
              <Typography variant="body2" sx={{ textAlign: 'center' }}>
                ¿La recordó? <Link component={RouterLink} to="/login">Inicie sesión</Link>
              </Typography>
            </Stack>
          )}
        </Box>
      </Box>
    </Box>
  )
}
