import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Typography } from '@mui/material'
import { api } from '../api/cliente.js'
import { useSesion } from '../auth/sesion.js'
import { useAvisos } from '../utilidades/avisos.js'
import { aplicarErrores } from '../utilidades/formularios.js'
import CampoTexto from './CampoTexto.jsx'

const CLAVE = /^(?=.*[A-Za-z])(?=.*[0-9]).+$/

/** Cambiar la contraseña con la sesión iniciada; sirve para dejar la temporal que llegó por correo. */
export default function DialogoCambiarClave({ abierto, onCerrar }) {
  const { usuario } = useSesion()
  const avisar = useAvisos()
  const [errorServidor, setErrorServidor] = useState(null)
  const { control, handleSubmit, setError, getValues, reset, formState: { isSubmitting } } = useForm({
    defaultValues: { actual: '', nueva: '', confirmar: '' },
  })

  const cerrar = () => {
    reset()
    setErrorServidor(null)
    onCerrar()
  }

  const enviar = async ({ actual, nueva }) => {
    setErrorServidor(null)
    try {
      await api('/auth/clave', { metodo: 'POST', cuerpo: { actual, nueva } })
      cerrar()
      avisar('Contraseña cambiada. Las sesiones abiertas en otros equipos se cerraron')
    } catch (e) {
      setErrorServidor(aplicarErrores(e, setError))
    }
  }

  return (
    <Dialog open={abierto} onClose={cerrar} maxWidth="xs" fullWidth>
      <Box component="form" noValidate onSubmit={handleSubmit(enviar)}>
        <DialogTitle>Cambiar contraseña</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              Esta sesión sigue abierta; las de otros equipos se cierran.
            </Typography>
            {errorServidor && <Alert severity="error">{errorServidor}</Alert>}
            <input type="text" name="username" autoComplete="username" value={usuario.usuario} readOnly hidden />
            <CampoTexto
              control={control}
              name="actual"
              label="Contraseña actual"
              type="password"
              autoComplete="current-password"
              autoFocus
              rules={{ required: 'Escriba la contraseña actual' }}
            />
            <CampoTexto
              control={control}
              name="nueva"
              label="Contraseña nueva"
              type="password"
              autoComplete="new-password"
              helperText="Mínimo 8 caracteres, con letras y números"
              rules={{
                required: 'Escriba la contraseña nueva',
                minLength: { value: 8, message: 'Mínimo 8 caracteres' },
                maxLength: { value: 72, message: 'Máximo 72 caracteres' },
                pattern: { value: CLAVE, message: 'Debe tener letras y números' },
                validate: (valor) => valor !== getValues('actual') || 'Debe ser distinta de la actual',
              }}
            />
            <CampoTexto
              control={control}
              name="confirmar"
              label="Repita la contraseña nueva"
              type="password"
              autoComplete="new-password"
              rules={{ validate: (valor) => valor === getValues('nueva') || 'Las contraseñas no coinciden' }}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={cerrar}>Cancelar</Button>
          <Button type="submit" variant="contained" loading={isSubmitting}>Guardar</Button>
        </DialogActions>
      </Box>
    </Dialog>
  )
}
