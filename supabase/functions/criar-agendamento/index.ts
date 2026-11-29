
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";

interface BookingPayload {
  clientName: string;
  clientPhone: string;
  clientEmail?: string;
  serviceId: string;
  date: string;
  startTime: string;
  notes?: string;
}

export default {
  fetch: withSupabase(
    { auth: "publishable" },
    async (req, ctx) => {
      if (req.method !== "POST") {
        return Response.json(
          { error: "Método não permitido." },
          { status: 405 }
        );
      }

      try {
        const payload: BookingPayload = await req.json();

        if (
          typeof payload.clientName !== "string" ||
          typeof payload.clientPhone !== "string" ||
          typeof payload.serviceId !== "string" ||
          typeof payload.date !== "string" ||
          typeof payload.startTime !== "string"
        ) {
          return Response.json(
            { error: "Dados obrigatórios inválidos." },
            { status: 400 }
          );
        }

        if (
          !payload.clientName.trim() ||
          !payload.clientPhone.trim() ||
          !payload.serviceId.trim() ||
          !payload.date.trim() ||
          !payload.startTime.trim()
        ) {
          return Response.json(
            { error: "Preencha todos os campos obrigatórios." },
            { status: 400 }
          );
        }

        if (
          payload.clientName.length > 120 ||
          payload.clientPhone.length > 30 ||
          (payload.clientEmail?.length ?? 0) > 254 ||
          (payload.notes?.length ?? 0) > 1000
        ) {
          return Response.json(
            { error: "Um ou mais campos excederam o limite permitido." },
            { status: 400 }
          );
        }

        const uuidPattern =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

        if (!uuidPattern.test(payload.serviceId)) {
          return Response.json(
            { error: "Serviço inválido." },
            { status: 400 }
          );
        }

        if (
          !/^\d{4}-\d{2}-\d{2}$/.test(payload.date) ||
          !/^([01]\d|2[0-3]):[0-5]\d$/.test(payload.startTime)
        ) {
          return Response.json(
            { error: "Data ou horário inválido." },
            { status: 400 }
          );
        }

        // Operação privilegiada somente no servidor.
        const db = ctx.supabaseAdmin;

        const { data, error } = await db.rpc(
          "criar_agendamento",
          {
            p_client_name: payload.clientName.trim(),
            p_client_phone: payload.clientPhone,
            p_client_email: payload.clientEmail?.trim() || null,
            p_service_id: payload.serviceId,
            p_date: payload.date,
            p_start_time: payload.startTime,
            p_notes: payload.notes?.trim() || null
          }
        );

        if (error) {
          console.error("Erro ao criar agendamento:", error);

          const conflict =
            error.message.includes("acabou de ser reservado");

          return Response.json(
            {
              error: conflict
                ? "Este horário acabou de ser reservado. Escolha outro."
                : error.message
            },
            { status: conflict ? 409 : 400 }
          );
        }

        return Response.json({
          success: true,
          message: "Agendamento realizado com sucesso!",
          appointment: data
        });

      } catch (error) {
        console.error("Erro inesperado:", error);

        return Response.json(
          { error: "Não foi possível processar o agendamento." },
          { status: 400 }
        );
      }
    }
  )
};
