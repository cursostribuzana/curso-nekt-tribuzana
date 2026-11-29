export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      ads_campanhas_diario: {
        Row: {
          atualizado_em: string | null
          campanha_id: string | null
          campanha_nome: string | null
          campanha_status: string | null
          chave: string
          cliente_id: string | null
          cliente_nome: string | null
          cliques: number | null
          cliques_todos: number | null
          conta_id: string | null
          conta_nome: string | null
          conversoes: number | null
          cpc: number | null
          cpm: number | null
          ctr: number | null
          custo_por_conversao: number | null
          data: string | null
          impressoes: number | null
          investimento: number | null
          moeda: string | null
          plataforma: string | null
          roas: number | null
          valor_conversoes: number | null
        }
        Insert: {
          atualizado_em?: string | null
          campanha_id?: string | null
          campanha_nome?: string | null
          campanha_status?: string | null
          chave: string
          cliente_id?: string | null
          cliente_nome?: string | null
          cliques?: number | null
          cliques_todos?: number | null
          conta_id?: string | null
          conta_nome?: string | null
          conversoes?: number | null
          cpc?: number | null
          cpm?: number | null
          ctr?: number | null
          custo_por_conversao?: number | null
          data?: string | null
          impressoes?: number | null
          investimento?: number | null
          moeda?: string | null
          plataforma?: string | null
          roas?: number | null
          valor_conversoes?: number | null
        }
        Update: {
          atualizado_em?: string | null
          campanha_id?: string | null
          campanha_nome?: string | null
          campanha_status?: string | null
          chave?: string
          cliente_id?: string | null
          cliente_nome?: string | null
          cliques?: number | null
          cliques_todos?: number | null
          conta_id?: string | null
          conta_nome?: string | null
          conversoes?: number | null
          cpc?: number | null
          cpm?: number | null
          ctr?: number | null
          custo_por_conversao?: number | null
          data?: string | null
          impressoes?: number | null
          investimento?: number | null
          moeda?: string | null
          plataforma?: string | null
          roas?: number | null
          valor_conversoes?: number | null
        }
        Relationships: []
      }
      ads_clientes: {
        Row: {
          chave: string
          cliente_id: string | null
          cliente_nome: string | null
          conta_id: string | null
          conta_nome: string | null
          moeda: string | null
          plataforma: string | null
          primeira_data: string | null
          ultima_data: string | null
        }
        Insert: {
          chave: string
          cliente_id?: string | null
          cliente_nome?: string | null
          conta_id?: string | null
          conta_nome?: string | null
          moeda?: string | null
          plataforma?: string | null
          primeira_data?: string | null
          ultima_data?: string | null
        }
        Update: {
          chave?: string
          cliente_id?: string | null
          cliente_nome?: string | null
          conta_id?: string | null
          conta_nome?: string | null
          moeda?: string | null
          plataforma?: string | null
          primeira_data?: string | null
          ultima_data?: string | null
        }
        Relationships: []
      }
      ads_criativos: {
        Row: {
          anuncio_criado_em: string | null
          anuncio_id: string | null
          anuncio_nome: string | null
          anuncio_status: string | null
          atualizado_em: string | null
          campanha_id: string | null
          campanha_nome: string | null
          chave: string
          cliente_id: string | null
          cliente_nome: string | null
          conjunto_id: string | null
          conjunto_nome: string | null
          conta_id: string | null
          conversoes_total: number | null
          criativo_id: string | null
          criativo_nome: string | null
          cta: string | null
          formato: string | null
          imagem_url: string | null
          impressoes_total: number | null
          instagram_permalink: string | null
          investimento_total: number | null
          midias: string | null
          miniatura_128_url: string | null
          miniatura_url: string | null
          plataforma: string | null
          previa_url: string | null
          primeira_data: string | null
          qtd_midias: number | null
          texto: string | null
          tipo_destino: string | null
          titulo: string | null
          ultima_data: string | null
          url_destino: string | null
          video_id: string | null
        }
        Insert: {
          anuncio_criado_em?: string | null
          anuncio_id?: string | null
          anuncio_nome?: string | null
          anuncio_status?: string | null
          atualizado_em?: string | null
          campanha_id?: string | null
          campanha_nome?: string | null
          chave: string
          cliente_id?: string | null
          cliente_nome?: string | null
          conjunto_id?: string | null
          conjunto_nome?: string | null
          conta_id?: string | null
          conversoes_total?: number | null
          criativo_id?: string | null
          criativo_nome?: string | null
          cta?: string | null
          formato?: string | null
          imagem_url?: string | null
          impressoes_total?: number | null
          instagram_permalink?: string | null
          investimento_total?: number | null
          midias?: string | null
          miniatura_128_url?: string | null
          miniatura_url?: string | null
          plataforma?: string | null
          previa_url?: string | null
          primeira_data?: string | null
          qtd_midias?: number | null
          texto?: string | null
          tipo_destino?: string | null
          titulo?: string | null
          ultima_data?: string | null
          url_destino?: string | null
          video_id?: string | null
        }
        Update: {
          anuncio_criado_em?: string | null
          anuncio_id?: string | null
          anuncio_nome?: string | null
          anuncio_status?: string | null
          atualizado_em?: string | null
          campanha_id?: string | null
          campanha_nome?: string | null
          chave?: string
          cliente_id?: string | null
          cliente_nome?: string | null
          conjunto_id?: string | null
          conjunto_nome?: string | null
          conta_id?: string | null
          conversoes_total?: number | null
          criativo_id?: string | null
          criativo_nome?: string | null
          cta?: string | null
          formato?: string | null
          imagem_url?: string | null
          impressoes_total?: number | null
          instagram_permalink?: string | null
          investimento_total?: number | null
          midias?: string | null
          miniatura_128_url?: string | null
          miniatura_url?: string | null
          plataforma?: string | null
          previa_url?: string | null
          primeira_data?: string | null
          qtd_midias?: number | null
          texto?: string | null
          tipo_destino?: string | null
          titulo?: string | null
          ultima_data?: string | null
          url_destino?: string | null
          video_id?: string | null
        }
        Relationships: []
      }
      ads_criativos_diario: {
        Row: {
          alcance: number | null
          anuncio_id: string | null
          anuncio_nome: string | null
          atualizado_em: string | null
          campanha_id: string | null
          campanha_nome: string | null
          chave: string
          cliente_id: string | null
          cliente_nome: string | null
          cliques: number | null
          cliques_todos: number | null
          conjunto_id: string | null
          conjunto_nome: string | null
          conta_id: string | null
          conversoes: number | null
          cpc: number | null
          cpm: number | null
          criativo_id: string | null
          ctr: number | null
          custo_por_conversao: number | null
          data: string | null
          engajamento_post: number | null
          frequencia: number | null
          impressoes: number | null
          investimento: number | null
          moeda: string | null
          plataforma: string | null
          ranking_conversao: string | null
          ranking_engajamento: string | null
          ranking_qualidade: string | null
          roas: number | null
          valor_conversoes: number | null
          video_p100: number | null
          video_p25: number | null
          video_p50: number | null
          video_p75: number | null
          video_reproducoes: number | null
          video_thruplay: number | null
        }
        Insert: {
          alcance?: number | null
          anuncio_id?: string | null
          anuncio_nome?: string | null
          atualizado_em?: string | null
          campanha_id?: string | null
          campanha_nome?: string | null
          chave: string
          cliente_id?: string | null
          cliente_nome?: string | null
          cliques?: number | null
          cliques_todos?: number | null
          conjunto_id?: string | null
          conjunto_nome?: string | null
          conta_id?: string | null
          conversoes?: number | null
          cpc?: number | null
          cpm?: number | null
          criativo_id?: string | null
          ctr?: number | null
          custo_por_conversao?: number | null
          data?: string | null
          engajamento_post?: number | null
          frequencia?: number | null
          impressoes?: number | null
          investimento?: number | null
          moeda?: string | null
          plataforma?: string | null
          ranking_conversao?: string | null
          ranking_engajamento?: string | null
          ranking_qualidade?: string | null
          roas?: number | null
          valor_conversoes?: number | null
          video_p100?: number | null
          video_p25?: number | null
          video_p50?: number | null
          video_p75?: number | null
          video_reproducoes?: number | null
          video_thruplay?: number | null
        }
        Update: {
          alcance?: number | null
          anuncio_id?: string | null
          anuncio_nome?: string | null
          atualizado_em?: string | null
          campanha_id?: string | null
          campanha_nome?: string | null
          chave?: string
          cliente_id?: string | null
          cliente_nome?: string | null
          cliques?: number | null
          cliques_todos?: number | null
          conjunto_id?: string | null
          conjunto_nome?: string | null
          conta_id?: string | null
          conversoes?: number | null
          cpc?: number | null
          cpm?: number | null
          criativo_id?: string | null
          ctr?: number | null
          custo_por_conversao?: number | null
          data?: string | null
          engajamento_post?: number | null
          frequencia?: number | null
          impressoes?: number | null
          investimento?: number | null
          moeda?: string | null
          plataforma?: string | null
          ranking_conversao?: string | null
          ranking_engajamento?: string | null
          ranking_qualidade?: string | null
          roas?: number | null
          valor_conversoes?: number | null
          video_p100?: number | null
          video_p25?: number | null
          video_p50?: number | null
          video_p75?: number | null
          video_reproducoes?: number | null
          video_thruplay?: number | null
        }
        Relationships: []
      }
      ads_criativos_miniaturas: {
        Row: {
          anuncio_id: string
          atualizado_em: string
          bytes: number | null
          chave: string
          cliente_id: string
          content_type: string | null
          criativo_id: string | null
          salvo_em: string | null
          storage_path: string | null
          tentativas: number
          ultimo_erro: string | null
        }
        Insert: {
          anuncio_id: string
          atualizado_em?: string
          bytes?: number | null
          chave: string
          cliente_id: string
          content_type?: string | null
          criativo_id?: string | null
          salvo_em?: string | null
          storage_path?: string | null
          tentativas?: number
          ultimo_erro?: string | null
        }
        Update: {
          anuncio_id?: string
          atualizado_em?: string
          bytes?: number | null
          chave?: string
          cliente_id?: string
          content_type?: string | null
          criativo_id?: string | null
          salvo_em?: string | null
          storage_path?: string | null
          tentativas?: number
          ultimo_erro?: string | null
        }
        Relationships: []
      }
      campanhas_config: {
        Row: {
          atualizado_em: string
          campanha_id: string
          cliente_id: string
          criado_em: string
          id: string
          plataforma: string
          tipo_conversao: string
        }
        Insert: {
          atualizado_em?: string
          campanha_id: string
          cliente_id: string
          criado_em?: string
          id?: string
          plataforma: string
          tipo_conversao: string
        }
        Update: {
          atualizado_em?: string
          campanha_id?: string
          cliente_id?: string
          criado_em?: string
          id?: string
          plataforma?: string
          tipo_conversao?: string
        }
        Relationships: [
          {
            foreignKeyName: "campanhas_config_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["cliente_id"]
          },
        ]
      }
      clientes: {
        Row: {
          ativo: boolean
          atualizado_em: string
          cliente_id: string
          criado_em: string
          logo_path: string | null
          nome_exibicao: string
        }
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          cliente_id: string
          criado_em?: string
          logo_path?: string | null
          nome_exibicao: string
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          cliente_id?: string
          criado_em?: string
          logo_path?: string | null
          nome_exibicao?: string
        }
        Relationships: []
      }
      clientes_metas: {
        Row: {
          atualizado_em: string
          cliente_id: string
          cpc_meta: number | null
          criado_em: string
          ctr_meta: number | null
          id: string
          plataforma: string
          vigente_desde: string
        }
        Insert: {
          atualizado_em?: string
          cliente_id: string
          cpc_meta?: number | null
          criado_em?: string
          ctr_meta?: number | null
          id?: string
          plataforma: string
          vigente_desde: string
        }
        Update: {
          atualizado_em?: string
          cliente_id?: string
          cpc_meta?: number | null
          criado_em?: string
          ctr_meta?: number | null
          id?: string
          plataforma?: string
          vigente_desde?: string
        }
        Relationships: [
          {
            foreignKeyName: "clientes_metas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["cliente_id"]
          },
        ]
      }
      clientes_metas_conversao: {
        Row: {
          atualizado_em: string
          cliente_id: string
          conversoes_meta: number | null
          cpa_meta: number | null
          criado_em: string
          id: string
          plataforma: string
          tipo_conversao: string
          vigente_desde: string
        }
        Insert: {
          atualizado_em?: string
          cliente_id: string
          conversoes_meta?: number | null
          cpa_meta?: number | null
          criado_em?: string
          id?: string
          plataforma: string
          tipo_conversao: string
          vigente_desde: string
        }
        Update: {
          atualizado_em?: string
          cliente_id?: string
          conversoes_meta?: number | null
          cpa_meta?: number | null
          criado_em?: string
          id?: string
          plataforma?: string
          tipo_conversao?: string
          vigente_desde?: string
        }
        Relationships: [
          {
            foreignKeyName: "clientes_metas_conversao_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["cliente_id"]
          },
        ]
      }
      clientes_verbas: {
        Row: {
          atualizado_em: string
          cliente_id: string
          criado_em: string
          id: string
          plataforma: string
          verba_mensal: number
          vigente_desde: string
        }
        Insert: {
          atualizado_em?: string
          cliente_id: string
          criado_em?: string
          id?: string
          plataforma: string
          verba_mensal: number
          vigente_desde: string
        }
        Update: {
          atualizado_em?: string
          cliente_id?: string
          criado_em?: string
          id?: string
          plataforma?: string
          verba_mensal?: number
          vigente_desde?: string
        }
        Relationships: [
          {
            foreignKeyName: "clientes_verbas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["cliente_id"]
          },
        ]
      }
      configuracoes: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          chave: string
          valor: string
        }
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          chave: string
          valor: string
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          chave?: string
          valor?: string
        }
        Relationships: []
      }
      ga4_campanhas: {
        Row: {
          atualizado_em: string | null
          campanha: string | null
          chave: string
          cliente_id: string | null
          cliente_nome: string | null
          data: string | null
          eventos_chave: number | null
          origem_midia: string | null
          receita_total: number | null
          sessoes: number | null
          sessoes_engajadas: number | null
          taxa_engajamento: number | null
          usuarios_ativos: number | null
        }
        Insert: {
          atualizado_em?: string | null
          campanha?: string | null
          chave: string
          cliente_id?: string | null
          cliente_nome?: string | null
          data?: string | null
          eventos_chave?: number | null
          origem_midia?: string | null
          receita_total?: number | null
          sessoes?: number | null
          sessoes_engajadas?: number | null
          taxa_engajamento?: number | null
          usuarios_ativos?: number | null
        }
        Update: {
          atualizado_em?: string | null
          campanha?: string | null
          chave?: string
          cliente_id?: string | null
          cliente_nome?: string | null
          data?: string | null
          eventos_chave?: number | null
          origem_midia?: string | null
          receita_total?: number | null
          sessoes?: number | null
          sessoes_engajadas?: number | null
          taxa_engajamento?: number | null
          usuarios_ativos?: number | null
        }
        Relationships: []
      }
      ga4_cliques_saida: {
        Row: {
          atualizado_em: string | null
          chave: string
          cliente_id: string | null
          cliente_nome: string | null
          cliques: number | null
          data: string | null
          dominio: string | null
          url: string | null
          usuarios: number | null
        }
        Insert: {
          atualizado_em?: string | null
          chave: string
          cliente_id?: string | null
          cliente_nome?: string | null
          cliques?: number | null
          data?: string | null
          dominio?: string | null
          url?: string | null
          usuarios?: number | null
        }
        Update: {
          atualizado_em?: string | null
          chave?: string
          cliente_id?: string | null
          cliente_nome?: string | null
          cliques?: number | null
          data?: string | null
          dominio?: string | null
          url?: string | null
          usuarios?: number | null
        }
        Relationships: []
      }
      ga4_dispositivos: {
        Row: {
          atualizado_em: string | null
          categoria: string | null
          chave: string
          cliente_id: string | null
          cliente_nome: string | null
          data: string | null
          duracao_media_sessao_seg: number | null
          duracao_total_seg: number | null
          modelo: string | null
          navegador: string | null
          novos_usuarios: number | null
          rejeicoes: number | null
          sessoes: number | null
          sessoes_engajadas: number | null
          sistema_operacional: string | null
          taxa_engajamento: number | null
          taxa_rejeicao: number | null
          usuarios_ativos: number | null
          visualizacoes: number | null
        }
        Insert: {
          atualizado_em?: string | null
          categoria?: string | null
          chave: string
          cliente_id?: string | null
          cliente_nome?: string | null
          data?: string | null
          duracao_media_sessao_seg?: number | null
          duracao_total_seg?: number | null
          modelo?: string | null
          navegador?: string | null
          novos_usuarios?: number | null
          rejeicoes?: number | null
          sessoes?: number | null
          sessoes_engajadas?: number | null
          sistema_operacional?: string | null
          taxa_engajamento?: number | null
          taxa_rejeicao?: number | null
          usuarios_ativos?: number | null
          visualizacoes?: number | null
        }
        Update: {
          atualizado_em?: string | null
          categoria?: string | null
          chave?: string
          cliente_id?: string | null
          cliente_nome?: string | null
          data?: string | null
          duracao_media_sessao_seg?: number | null
          duracao_total_seg?: number | null
          modelo?: string | null
          navegador?: string | null
          novos_usuarios?: number | null
          rejeicoes?: number | null
          sessoes?: number | null
          sessoes_engajadas?: number | null
          sistema_operacional?: string | null
          taxa_engajamento?: number | null
          taxa_rejeicao?: number | null
          usuarios_ativos?: number | null
          visualizacoes?: number | null
        }
        Relationships: []
      }
      ga4_eventos: {
        Row: {
          atualizado_em: string | null
          chave: string
          cliente_id: string | null
          cliente_nome: string | null
          data: string | null
          evento: string | null
          eventos: number | null
          eventos_chave: number | null
          eventos_por_usuario: number | null
          usuarios: number | null
        }
        Insert: {
          atualizado_em?: string | null
          chave: string
          cliente_id?: string | null
          cliente_nome?: string | null
          data?: string | null
          evento?: string | null
          eventos?: number | null
          eventos_chave?: number | null
          eventos_por_usuario?: number | null
          usuarios?: number | null
        }
        Update: {
          atualizado_em?: string | null
          chave?: string
          cliente_id?: string | null
          cliente_nome?: string | null
          data?: string | null
          evento?: string | null
          eventos?: number | null
          eventos_chave?: number | null
          eventos_por_usuario?: number | null
          usuarios?: number | null
        }
        Relationships: []
      }
      ga4_landing_pages: {
        Row: {
          atualizado_em: string | null
          canal: string | null
          chave: string
          cliente_id: string | null
          cliente_nome: string | null
          data: string | null
          eventos_chave: number | null
          landing_page: string | null
          novos_usuarios: number | null
          sessoes: number | null
          sessoes_engajadas: number | null
          taxa_conversao: number | null
          taxa_engajamento: number | null
        }
        Insert: {
          atualizado_em?: string | null
          canal?: string | null
          chave: string
          cliente_id?: string | null
          cliente_nome?: string | null
          data?: string | null
          eventos_chave?: number | null
          landing_page?: string | null
          novos_usuarios?: number | null
          sessoes?: number | null
          sessoes_engajadas?: number | null
          taxa_conversao?: number | null
          taxa_engajamento?: number | null
        }
        Update: {
          atualizado_em?: string | null
          canal?: string | null
          chave?: string
          cliente_id?: string | null
          cliente_nome?: string | null
          data?: string | null
          eventos_chave?: number | null
          landing_page?: string | null
          novos_usuarios?: number | null
          sessoes?: number | null
          sessoes_engajadas?: number | null
          taxa_conversao?: number | null
          taxa_engajamento?: number | null
        }
        Relationships: []
      }
      ga4_localizacao: {
        Row: {
          atualizado_em: string | null
          chave: string
          cidade: string | null
          cliente_id: string | null
          cliente_nome: string | null
          data: string | null
          duracao_media_sessao_seg: number | null
          duracao_total_seg: number | null
          novos_usuarios: number | null
          pais: string | null
          pais_codigo: string | null
          regiao: string | null
          rejeicoes: number | null
          sessoes: number | null
          sessoes_engajadas: number | null
          taxa_engajamento: number | null
          taxa_rejeicao: number | null
          usuarios_ativos: number | null
          visualizacoes: number | null
        }
        Insert: {
          atualizado_em?: string | null
          chave: string
          cidade?: string | null
          cliente_id?: string | null
          cliente_nome?: string | null
          data?: string | null
          duracao_media_sessao_seg?: number | null
          duracao_total_seg?: number | null
          novos_usuarios?: number | null
          pais?: string | null
          pais_codigo?: string | null
          regiao?: string | null
          rejeicoes?: number | null
          sessoes?: number | null
          sessoes_engajadas?: number | null
          taxa_engajamento?: number | null
          taxa_rejeicao?: number | null
          usuarios_ativos?: number | null
          visualizacoes?: number | null
        }
        Update: {
          atualizado_em?: string | null
          chave?: string
          cidade?: string | null
          cliente_id?: string | null
          cliente_nome?: string | null
          data?: string | null
          duracao_media_sessao_seg?: number | null
          duracao_total_seg?: number | null
          novos_usuarios?: number | null
          pais?: string | null
          pais_codigo?: string | null
          regiao?: string | null
          rejeicoes?: number | null
          sessoes?: number | null
          sessoes_engajadas?: number | null
          taxa_engajamento?: number | null
          taxa_rejeicao?: number | null
          usuarios_ativos?: number | null
          visualizacoes?: number | null
        }
        Relationships: []
      }
      ga4_origem_trafego: {
        Row: {
          atualizado_em: string | null
          chave: string
          cliente_id: string | null
          cliente_nome: string | null
          data: string | null
          midia: string | null
          origem: string | null
          plataforma_origem: string | null
          rejeicoes: number | null
          sessoes: number | null
          sessoes_engajadas: number | null
          taxa_engajamento: number | null
          taxa_rejeicao: number | null
          usuarios_ativos: number | null
        }
        Insert: {
          atualizado_em?: string | null
          chave: string
          cliente_id?: string | null
          cliente_nome?: string | null
          data?: string | null
          midia?: string | null
          origem?: string | null
          plataforma_origem?: string | null
          rejeicoes?: number | null
          sessoes?: number | null
          sessoes_engajadas?: number | null
          taxa_engajamento?: number | null
          taxa_rejeicao?: number | null
          usuarios_ativos?: number | null
        }
        Update: {
          atualizado_em?: string | null
          chave?: string
          cliente_id?: string | null
          cliente_nome?: string | null
          data?: string | null
          midia?: string | null
          origem?: string | null
          plataforma_origem?: string | null
          rejeicoes?: number | null
          sessoes?: number | null
          sessoes_engajadas?: number | null
          taxa_engajamento?: number | null
          taxa_rejeicao?: number | null
          usuarios_ativos?: number | null
        }
        Relationships: []
      }
      ga4_paginas: {
        Row: {
          atualizado_em: string | null
          chave: string
          cliente_id: string | null
          cliente_nome: string | null
          data: string | null
          duracao_engajamento_seg: number | null
          pagina: string | null
          tempo_medio_por_usuario_seg: number | null
          titulo: string | null
          usuarios_ativos: number | null
          visualizacoes: number | null
        }
        Insert: {
          atualizado_em?: string | null
          chave: string
          cliente_id?: string | null
          cliente_nome?: string | null
          data?: string | null
          duracao_engajamento_seg?: number | null
          pagina?: string | null
          tempo_medio_por_usuario_seg?: number | null
          titulo?: string | null
          usuarios_ativos?: number | null
          visualizacoes?: number | null
        }
        Update: {
          atualizado_em?: string | null
          chave?: string
          cliente_id?: string | null
          cliente_nome?: string | null
          data?: string | null
          duracao_engajamento_seg?: number | null
          pagina?: string | null
          tempo_medio_por_usuario_seg?: number | null
          titulo?: string | null
          usuarios_ativos?: number | null
          visualizacoes?: number | null
        }
        Relationships: []
      }
      ga4_visao_geral: {
        Row: {
          atualizado_em: string | null
          chave: string
          cliente_id: string | null
          cliente_nome: string | null
          data: string | null
          duracao_media_sessao_seg: number | null
          duracao_total_seg: number | null
          novos_usuarios: number | null
          receita_compras: number | null
          receita_total: number | null
          rejeicoes: number | null
          sessoes: number | null
          sessoes_engajadas: number | null
          taxa_engajamento: number | null
          taxa_rejeicao: number | null
          transacoes: number | null
          usuarios_ativos: number | null
          usuarios_ativos_28d: number | null
          usuarios_ativos_7d: number | null
          visualizacoes: number | null
          visualizacoes_por_sessao: number | null
        }
        Insert: {
          atualizado_em?: string | null
          chave: string
          cliente_id?: string | null
          cliente_nome?: string | null
          data?: string | null
          duracao_media_sessao_seg?: number | null
          duracao_total_seg?: number | null
          novos_usuarios?: number | null
          receita_compras?: number | null
          receita_total?: number | null
          rejeicoes?: number | null
          sessoes?: number | null
          sessoes_engajadas?: number | null
          taxa_engajamento?: number | null
          taxa_rejeicao?: number | null
          transacoes?: number | null
          usuarios_ativos?: number | null
          usuarios_ativos_28d?: number | null
          usuarios_ativos_7d?: number | null
          visualizacoes?: number | null
          visualizacoes_por_sessao?: number | null
        }
        Update: {
          atualizado_em?: string | null
          chave?: string
          cliente_id?: string | null
          cliente_nome?: string | null
          data?: string | null
          duracao_media_sessao_seg?: number | null
          duracao_total_seg?: number | null
          novos_usuarios?: number | null
          receita_compras?: number | null
          receita_total?: number | null
          rejeicoes?: number | null
          sessoes?: number | null
          sessoes_engajadas?: number | null
          taxa_engajamento?: number | null
          taxa_rejeicao?: number | null
          transacoes?: number | null
          usuarios_ativos?: number | null
          usuarios_ativos_28d?: number | null
          usuarios_ativos_7d?: number | null
          visualizacoes?: number | null
          visualizacoes_por_sessao?: number | null
        }
        Relationships: []
      }
      gsc_consultas: {
        Row: {
          atualizado_em: string | null
          chave: string
          cliente_id: string | null
          cliente_nome: string | null
          cliques: number | null
          consulta: string | null
          ctr: number | null
          data: string | null
          impressoes: number | null
          posicao_media: number | null
          posicao_x_impressoes: number | null
          site: string | null
        }
        Insert: {
          atualizado_em?: string | null
          chave: string
          cliente_id?: string | null
          cliente_nome?: string | null
          cliques?: number | null
          consulta?: string | null
          ctr?: number | null
          data?: string | null
          impressoes?: number | null
          posicao_media?: number | null
          posicao_x_impressoes?: number | null
          site?: string | null
        }
        Update: {
          atualizado_em?: string | null
          chave?: string
          cliente_id?: string | null
          cliente_nome?: string | null
          cliques?: number | null
          consulta?: string | null
          ctr?: number | null
          data?: string | null
          impressoes?: number | null
          posicao_media?: number | null
          posicao_x_impressoes?: number | null
          site?: string | null
        }
        Relationships: []
      }
      gsc_diario: {
        Row: {
          atualizado_em: string | null
          chave: string
          cliente_id: string | null
          cliente_nome: string | null
          cliques: number | null
          ctr: number | null
          data: string | null
          impressoes: number | null
          posicao_media: number | null
          posicao_x_impressoes: number | null
          site: string | null
        }
        Insert: {
          atualizado_em?: string | null
          chave: string
          cliente_id?: string | null
          cliente_nome?: string | null
          cliques?: number | null
          ctr?: number | null
          data?: string | null
          impressoes?: number | null
          posicao_media?: number | null
          posicao_x_impressoes?: number | null
          site?: string | null
        }
        Update: {
          atualizado_em?: string | null
          chave?: string
          cliente_id?: string | null
          cliente_nome?: string | null
          cliques?: number | null
          ctr?: number | null
          data?: string | null
          impressoes?: number | null
          posicao_media?: number | null
          posicao_x_impressoes?: number | null
          site?: string | null
        }
        Relationships: []
      }
      gsc_dispositivos: {
        Row: {
          atualizado_em: string | null
          chave: string
          cliente_id: string | null
          cliente_nome: string | null
          cliques: number | null
          ctr: number | null
          data: string | null
          dispositivo: string | null
          impressoes: number | null
          posicao_media: number | null
          posicao_x_impressoes: number | null
          site: string | null
        }
        Insert: {
          atualizado_em?: string | null
          chave: string
          cliente_id?: string | null
          cliente_nome?: string | null
          cliques?: number | null
          ctr?: number | null
          data?: string | null
          dispositivo?: string | null
          impressoes?: number | null
          posicao_media?: number | null
          posicao_x_impressoes?: number | null
          site?: string | null
        }
        Update: {
          atualizado_em?: string | null
          chave?: string
          cliente_id?: string | null
          cliente_nome?: string | null
          cliques?: number | null
          ctr?: number | null
          data?: string | null
          dispositivo?: string | null
          impressoes?: number | null
          posicao_media?: number | null
          posicao_x_impressoes?: number | null
          site?: string | null
        }
        Relationships: []
      }
      gsc_paginas: {
        Row: {
          atualizado_em: string | null
          chave: string
          cliente_id: string | null
          cliente_nome: string | null
          cliques: number | null
          ctr: number | null
          data: string | null
          impressoes: number | null
          pagina: string | null
          posicao_media: number | null
          posicao_x_impressoes: number | null
          site: string | null
        }
        Insert: {
          atualizado_em?: string | null
          chave: string
          cliente_id?: string | null
          cliente_nome?: string | null
          cliques?: number | null
          ctr?: number | null
          data?: string | null
          impressoes?: number | null
          pagina?: string | null
          posicao_media?: number | null
          posicao_x_impressoes?: number | null
          site?: string | null
        }
        Update: {
          atualizado_em?: string | null
          chave?: string
          cliente_id?: string | null
          cliente_nome?: string | null
          cliques?: number | null
          ctr?: number | null
          data?: string | null
          impressoes?: number | null
          pagina?: string | null
          posicao_media?: number | null
          posicao_x_impressoes?: number | null
          site?: string | null
        }
        Relationships: []
      }
      gsc_paises: {
        Row: {
          atualizado_em: string | null
          chave: string
          cliente_id: string | null
          cliente_nome: string | null
          cliques: number | null
          ctr: number | null
          data: string | null
          impressoes: number | null
          pais_codigo: string | null
          posicao_media: number | null
          posicao_x_impressoes: number | null
          site: string | null
        }
        Insert: {
          atualizado_em?: string | null
          chave: string
          cliente_id?: string | null
          cliente_nome?: string | null
          cliques?: number | null
          ctr?: number | null
          data?: string | null
          impressoes?: number | null
          pais_codigo?: string | null
          posicao_media?: number | null
          posicao_x_impressoes?: number | null
          site?: string | null
        }
        Update: {
          atualizado_em?: string | null
          chave?: string
          cliente_id?: string | null
          cliente_nome?: string | null
          cliques?: number | null
          ctr?: number | null
          data?: string | null
          impressoes?: number | null
          pais_codigo?: string | null
          posicao_media?: number | null
          posicao_x_impressoes?: number | null
          site?: string | null
        }
        Relationships: []
      }
      ia_geracoes: {
        Row: {
          chave: string | null
          cliente_id: string
          criado_em: string
          criado_por: string | null
          custo_usd: number | null
          id: string
          modelo: string
          relatorio_id: string | null
          sucesso: boolean
          tentativa: number
          tipo: string
          tokens_entrada: number | null
          tokens_saida: number | null
        }
        Insert: {
          chave?: string | null
          cliente_id: string
          criado_em?: string
          criado_por?: string | null
          custo_usd?: number | null
          id?: string
          modelo: string
          relatorio_id?: string | null
          sucesso: boolean
          tentativa?: number
          tipo: string
          tokens_entrada?: number | null
          tokens_saida?: number | null
        }
        Update: {
          chave?: string | null
          cliente_id?: string
          criado_em?: string
          criado_por?: string | null
          custo_usd?: number | null
          id?: string
          modelo?: string
          relatorio_id?: string | null
          sucesso?: boolean
          tentativa?: number
          tipo?: string
          tokens_entrada?: number | null
          tokens_saida?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ia_geracoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "ia_geracoes_relatorio_id_fkey"
            columns: ["relatorio_id"]
            isOneToOne: false
            referencedRelation: "relatorios"
            referencedColumns: ["id"]
          },
        ]
      }
      perfis: {
        Row: {
          ativo: boolean
          atualizado_em: string
          cliente_id: string | null
          criado_em: string
          email: string
          nome: string
          papel: string
          user_id: string
        }
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          cliente_id?: string | null
          criado_em?: string
          email: string
          nome: string
          papel: string
          user_id: string
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          cliente_id?: string | null
          criado_em?: string
          email?: string
          nome?: string
          papel?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "perfis_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["cliente_id"]
          },
        ]
      }
      relatorios: {
        Row: {
          atualizado_em: string
          cliente_id: string
          criado_em: string
          criado_por: string | null
          criado_por_nome: string
          dados: Json
          id: string
          pdf_path: string | null
          periodo_fim: string
          periodo_inicio: string
          status: string
          textos: Json
          tipo: string
        }
        Insert: {
          atualizado_em?: string
          cliente_id: string
          criado_em?: string
          criado_por?: string | null
          criado_por_nome: string
          dados?: Json
          id?: string
          pdf_path?: string | null
          periodo_fim: string
          periodo_inicio: string
          status?: string
          textos?: Json
          tipo: string
        }
        Update: {
          atualizado_em?: string
          cliente_id?: string
          criado_em?: string
          criado_por?: string | null
          criado_por_nome?: string
          dados?: Json
          id?: string
          pdf_path?: string | null
          periodo_fim?: string
          periodo_inicio?: string
          status?: string
          textos?: Json
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "relatorios_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["cliente_id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      ads_campanhas: {
        Args: {
          p_cliente: string
          p_fim: string
          p_inicio: string
          p_plataforma?: string
        }
        Returns: {
          campanha_id: string
          campanha_nome: string
          campanha_status: string
          cliques: number
          contagem_disponivel: boolean
          conversoes: number
          impressoes: number
          investimento: number
          plataforma: string
          tipo_conversao: string
        }[]
      }
      ads_criativos_desempenho: {
        Args: { p_cliente: string; p_fim: string; p_inicio: string }
        Returns: {
          anuncio_id: string
          anuncio_nome: string
          campanha_id: string
          campanha_nome: string
          cliques: number
          conjunto_nome: string
          contagem_disponivel: boolean
          conversoes: number
          dias_com_entrega: number
          engajamento: number
          impressoes: number
          investimento: number
          ranking_conversao: string
          ranking_engajamento: string
          ranking_qualidade: string
          tipo_conversao: string
          video_p100: number
          video_p25: number
          video_p50: number
          video_p75: number
          video_reproducoes: number
          video_thruplay: number
        }[]
      }
      ads_dia_semana: {
        Args: {
          p_cliente: string
          p_fim: string
          p_inicio: string
          p_plataforma?: string
        }
        Returns: {
          cliques: number
          contagem_disponivel: boolean
          conversoes: number
          dia_semana: number
          impressoes: number
          investimento: number
          plataforma: string
          tipo_conversao: string
        }[]
      }
      ads_diario: {
        Args: {
          p_cliente: string
          p_fim: string
          p_inicio: string
          p_plataforma?: string
        }
        Returns: {
          cliques: number
          contagem_disponivel: boolean
          conversoes: number
          data: string
          impressoes: number
          investimento: number
          plataforma: string
          tipo_conversao: string
        }[]
      }
      ads_resumo: {
        Args: {
          p_cliente?: string
          p_fim: string
          p_inicio: string
          p_plataforma?: string
        }
        Returns: {
          campanhas: number
          cliente_id: string
          cliques: number
          contagem_disponivel: boolean
          conversoes: number
          impressoes: number
          investimento: number
          plataforma: string
          tipo_conversao: string
        }[]
      }
      busca_consultas: {
        Args: {
          p_cliente: string
          p_filtro?: string
          p_fim: string
          p_inicio: string
          p_limite?: number
        }
        Returns: {
          cliques: number
          consulta: string
          impressoes: number
          posicao_x_impressoes: number
        }[]
      }
      busca_diario: {
        Args: { p_cliente: string; p_fim: string; p_inicio: string }
        Returns: {
          cliques: number
          data: string
          impressoes: number
          posicao_x_impressoes: number
        }[]
      }
      busca_dispositivos: {
        Args: { p_cliente: string; p_fim: string; p_inicio: string }
        Returns: {
          cliques: number
          dispositivo: string
          impressoes: number
          posicao_x_impressoes: number
        }[]
      }
      busca_paginas: {
        Args: {
          p_cliente: string
          p_filtro?: string
          p_fim: string
          p_inicio: string
          p_limite?: number
        }
        Returns: {
          cliques: number
          impressoes: number
          pagina: string
          posicao_x_impressoes: number
        }[]
      }
      busca_paises: {
        Args: {
          p_cliente: string
          p_fim: string
          p_inicio: string
          p_limite?: number
        }
        Returns: {
          cliques: number
          impressoes: number
          pais_codigo: string
          posicao_x_impressoes: number
        }[]
      }
      busca_resumo: {
        Args: { p_cliente: string; p_fim: string; p_inicio: string }
        Returns: {
          cliques: number
          impressoes: number
          posicao_x_impressoes: number
        }[]
      }
      campanhas_para_classificar: {
        Args: { p_cliente: string }
        Returns: {
          campanha_id: string
          campanha_nome: string
          campanha_status: string
          investimento: number
          plataforma: string
          primeira_data: string
          tipo_conversao: string
          ultima_data: string
        }[]
      }
      frescor_dados: {
        Args: { p_cliente?: string }
        Returns: {
          cliente_id: string
          fonte: string
          ultima_carga: string
          ultima_data: string
        }[]
      }
      metas_conversao_periodo: {
        Args: { p_cliente?: string; p_fim: string; p_inicio: string }
        Returns: {
          cliente_id: string
          conversoes_meta_mensal: number
          conversoes_meta_periodo: number
          cpa_meta: number
          plataforma: string
          tipo_conversao: string
        }[]
      }
      metas_periodo: {
        Args: { p_cliente?: string; p_fim: string }
        Returns: {
          cliente_id: string
          cpc_meta: number
          ctr_meta: number
          plataforma: string
        }[]
      }
      saude_acesso: {
        Args: never
        Returns: {
          rls_ligada: boolean
          tabela: string
          tem_leitura: boolean
          tem_politica: boolean
        }[]
      }
      site_cidades: {
        Args: {
          p_cliente: string
          p_fim: string
          p_inicio: string
          p_limite?: number
        }
        Returns: {
          cidade: string
          novos_usuarios: number
          pais: string
          regiao: string
          sessoes: number
        }[]
      }
      site_diario: {
        Args: { p_cliente: string; p_fim: string; p_inicio: string }
        Returns: {
          data: string
          duracao_total_seg: number
          novos_usuarios: number
          sessoes: number
          sessoes_engajadas: number
          visualizacoes: number
        }[]
      }
      site_dispositivos: {
        Args: { p_cliente: string; p_fim: string; p_inicio: string }
        Returns: {
          categoria: string
          duracao_total_seg: number
          sessoes: number
          sessoes_engajadas: number
        }[]
      }
      site_landing_pages: {
        Args: {
          p_cliente: string
          p_fim: string
          p_inicio: string
          p_limite?: number
        }
        Returns: {
          eventos_chave: number
          landing_page: string
          novos_usuarios: number
          sessoes: number
          sessoes_engajadas: number
        }[]
      }
      site_origens: {
        Args: {
          p_cliente: string
          p_fim: string
          p_inicio: string
          p_limite?: number
        }
        Returns: {
          origem_midia: string
          sessoes: number
          sessoes_engajadas: number
        }[]
      }
      site_origens_por_grupo: {
        Args: { p_cliente: string; p_fim: string; p_inicio: string }
        Returns: {
          grupo: string
          midia: string
          origem: string
          sessoes: number
          sessoes_engajadas: number
        }[]
      }
      site_pago_organico: {
        Args: { p_cliente: string; p_fim: string; p_inicio: string }
        Returns: {
          data: string
          grupo: string
          sessoes: number
        }[]
      }
      site_resumo: {
        Args: { p_cliente: string; p_fim: string; p_inicio: string }
        Returns: {
          duracao_total_seg: number
          novos_usuarios: number
          sessoes: number
          sessoes_engajadas: number
          visualizacoes: number
        }[]
      }
      verba_periodo: {
        Args: { p_cliente?: string; p_fim: string; p_inicio: string }
        Returns: {
          cliente_id: string
          dias_sem_verba: number
          plataforma: string
          verba_mensal_final: number
          verba_periodo: number
        }[]
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
