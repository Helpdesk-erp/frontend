import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Box, Grid, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography,
} from '@mui/material'
import { api } from '../../api/cliente.js'
import { CargandoDashboard, ErrorCarga } from '../../componentes/Cargando.jsx'
import { ChipEstado } from '../../componentes/Chips.jsx'
import Encabezado from '../../componentes/Encabezado.jsx'
import Seccion from '../../componentes/Seccion.jsx'
import TarjetaIndicador from '../../componentes/TarjetaIndicador.jsx'
import Vacio from '../../componentes/Vacio.jsx'
import { fecha, METODOS_PAGO, PAQUETES, periodo, pesos } from '../../utilidades/formato.js'

const SOLO_ESCRITORIO = { display: { xs: 'none', md: 'table-cell' } }

/** RF-36. Historial completo de pagos del cliente que tiene la sesión iniciada. */
export default function MisPagos() {
  const { data: pagos, isPending, error } = useQuery({ queryKey: ['pagos', 'mios'], queryFn: () => api('/pagos/mios') })

  const totales = useMemo(() => {
    const aprobados = (pagos ?? []).filter((p) => p.estado === 'aprobado')
    return {
      pagado: aprobados.reduce((suma, p) => suma + p.valor, 0),
      aprobados: aprobados.length,
      rechazados: (pagos ?? []).filter((p) => p.estado === 'rechazado').length,
    }
  }, [pagos])

  if (isPending) return <CargandoDashboard />
  if (error) return <ErrorCarga error={error} />

  return (
    <Stack spacing={3}>
      <Encabezado titulo="Mis pagos" subtitulo="Mensualidades de los paquetes que tiene contratados, de la más reciente a la más antigua." />

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 4 }}><TarjetaIndicador etiqueta="Total pagado" valor={pesos(totales.pagado)} /></Grid>
        <Grid size={{ xs: 6, sm: 4 }}><TarjetaIndicador etiqueta="Pagos aprobados" valor={totales.aprobados} /></Grid>
        <Grid size={{ xs: 6, sm: 4 }}>
          <TarjetaIndicador etiqueta="Rechazados" valor={totales.rechazados} detalle={totales.rechazados ? 'un pago rechazado suspende el paquete' : undefined} />
        </Grid>
      </Grid>

      <Seccion titulo="Historial" sinRelleno>
        {pagos.length === 0 ? (
          <Box sx={{ px: 2.5 }}><Vacio>No hay pagos registrados.</Vacio></Box>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ pl: 2.5 }}>Periodo</TableCell>
                  <TableCell>Paquete</TableCell>
                  <TableCell sx={SOLO_ESCRITORIO}>Fecha</TableCell>
                  <TableCell sx={SOLO_ESCRITORIO}>Método</TableCell>
                  <TableCell align="right">Valor</TableCell>
                  <TableCell sx={{ pr: 2.5 }}>Estado</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {pagos.map((pago) => (
                  <TableRow key={pago.id}>
                    <TableCell sx={{ pl: 2.5 }}>
                      {periodo(pago.periodo)}
                      <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary' }}>{pago.id}</Typography>
                    </TableCell>
                    <TableCell>{PAQUETES[pago.paquete_id] ?? pago.paquete_id}</TableCell>
                    <TableCell sx={SOLO_ESCRITORIO}>{fecha(pago.fecha)}</TableCell>
                    <TableCell sx={SOLO_ESCRITORIO}>{METODOS_PAGO[pago.metodo] ?? pago.metodo}</TableCell>
                    <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{pesos(pago.valor)}</TableCell>
                    <TableCell sx={{ pr: 2.5 }}>
                      <ChipEstado estado={pago.estado} />
                      {pago.motivo_rechazo && (
                        <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary', mt: 0.5 }}>{pago.motivo_rechazo}</Typography>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Seccion>
    </Stack>
  )
}
