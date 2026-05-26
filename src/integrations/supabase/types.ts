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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      academy_applications: {
        Row: {
          created_at: string
          id: string
          instagram: string | null
          name: string
          role: string
          status: string
          website: string | null
          why: string
        }
        Insert: {
          created_at?: string
          id?: string
          instagram?: string | null
          name: string
          role: string
          status?: string
          website?: string | null
          why: string
        }
        Update: {
          created_at?: string
          id?: string
          instagram?: string | null
          name?: string
          role?: string
          status?: string
          website?: string | null
          why?: string
        }
        Relationships: []
      }
      academy_interview_requests: {
        Row: {
          created_at: string
          email: string
          id: string
          name: string
          notes: string | null
          source: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          name: string
          notes?: string | null
          source?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          name?: string
          notes?: string | null
          source?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      advertiser_inquiries: {
        Row: {
          budget: string | null
          company: string | null
          created_at: string
          email: string
          id: string
          message: string
          name: string
          status: string
        }
        Insert: {
          budget?: string | null
          company?: string | null
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          status?: string
        }
        Update: {
          budget?: string | null
          company?: string | null
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          status?: string
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: string
        }
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value: string
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: string
        }
        Relationships: []
      }
      beats: {
        Row: {
          audio_url: string | null
          cover_url: string | null
          created_at: string
          genre: string | null
          id: string
          owner_id: string | null
          preview_url: string | null
          price: number
          producer: string
          published: boolean
          sales_count: number
          title: string
          updated_at: string
        }
        Insert: {
          audio_url?: string | null
          cover_url?: string | null
          created_at?: string
          genre?: string | null
          id?: string
          owner_id?: string | null
          preview_url?: string | null
          price?: number
          producer: string
          published?: boolean
          sales_count?: number
          title: string
          updated_at?: string
        }
        Update: {
          audio_url?: string | null
          cover_url?: string | null
          created_at?: string
          genre?: string | null
          id?: string
          owner_id?: string | null
          preview_url?: string | null
          price?: number
          producer?: string
          published?: boolean
          sales_count?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      champions: {
        Row: {
          achieved_at: string
          artist_name: string
          artist_slug: string | null
          city: string | null
          days_survived: number
          genre: string | null
          id: string
          milestone: string
          photo_url: string | null
          snippet_id: string | null
          snippet_mp3_url: string | null
          survival_score: number
          total_plays: number
          total_votes: number
          user_id: string
        }
        Insert: {
          achieved_at?: string
          artist_name: string
          artist_slug?: string | null
          city?: string | null
          days_survived?: number
          genre?: string | null
          id?: string
          milestone: string
          photo_url?: string | null
          snippet_id?: string | null
          snippet_mp3_url?: string | null
          survival_score?: number
          total_plays?: number
          total_votes?: number
          user_id: string
        }
        Update: {
          achieved_at?: string
          artist_name?: string
          artist_slug?: string | null
          city?: string | null
          days_survived?: number
          genre?: string | null
          id?: string
          milestone?: string
          photo_url?: string | null
          snippet_id?: string | null
          snippet_mp3_url?: string | null
          survival_score?: number
          total_plays?: number
          total_votes?: number
          user_id?: string
        }
        Relationships: []
      }
      daily_rankings: {
        Row: {
          artist_name: string
          created_at: string
          date: string
          id: string
          plays_today: number
          rank_position: number
          snippet_id: string
          survival_score: number
          total_plays: number
          total_votes: number
          user_id: string
          votes_today: number
        }
        Insert: {
          artist_name: string
          created_at?: string
          date: string
          id?: string
          plays_today?: number
          rank_position: number
          snippet_id: string
          survival_score?: number
          total_plays?: number
          total_votes?: number
          user_id: string
          votes_today?: number
        }
        Update: {
          artist_name?: string
          created_at?: string
          date?: string
          id?: string
          plays_today?: number
          rank_position?: number
          snippet_id?: string
          survival_score?: number
          total_plays?: number
          total_votes?: number
          user_id?: string
          votes_today?: number
        }
        Relationships: []
      }
      discovery_settings: {
        Row: {
          id: number
          min_plays: number
          min_votes: number
          top_percent_threshold: number
          updated_at: string
        }
        Insert: {
          id?: number
          min_plays?: number
          min_votes?: number
          top_percent_threshold?: number
          updated_at?: string
        }
        Update: {
          id?: number
          min_plays?: number
          min_votes?: number
          top_percent_threshold?: number
          updated_at?: string
        }
        Relationships: []
      }
      distro_clicks: {
        Row: {
          created_at: string
          id: string
          source: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          source: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          source?: string
          user_id?: string | null
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json
          recipient_email: string | null
          recipient_user_id: string | null
          status: string
          subject: string | null
          template_name: string
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json
          recipient_email?: string | null
          recipient_user_id?: string | null
          status?: string
          subject?: string | null
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json
          recipient_email?: string | null
          recipient_user_id?: string | null
          status?: string
          subject?: string | null
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      event_post_quotas: {
        Row: {
          posts_used: number
          updated_at: string
          user_id: string
          week_start: string
        }
        Insert: {
          posts_used?: number
          updated_at?: string
          user_id: string
          week_start: string
        }
        Update: {
          posts_used?: number
          updated_at?: string
          user_id?: string
          week_start?: string
        }
        Relationships: []
      }
      event_reviews: {
        Row: {
          comment: string
          created_at: string
          event_id: string
          id: string
          rating: number
          reviewer_name: string
          user_id: string | null
        }
        Insert: {
          comment: string
          created_at?: string
          event_id: string
          id?: string
          rating: number
          reviewer_name: string
          user_id?: string | null
        }
        Update: {
          comment?: string
          created_at?: string
          event_id?: string
          id?: string
          rating?: number
          reviewer_name?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_reviews_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          absorb_fees: boolean
          additional_images: string[]
          address_line1: string | null
          address_line2: string | null
          address_visibility: string
          category: string | null
          city: string
          contact_email: string | null
          country: string
          created_at: string
          description: string
          end_at: string | null
          event_date: string
          event_type: string
          external_link: string | null
          external_url: string | null
          faqs: Json
          flyer_url: string
          host_email: string
          host_name: string
          id: string
          location_type: string
          max_tickets_per_order: number
          name: string
          online_url: string | null
          performers: Json
          plan_at_post: string
          postal_code: string | null
          posting_fee_cents: number
          recurrence: Json | null
          state: string | null
          status: string
          stripe_session_id: string | null
          tags: string[]
          ticketing_enabled: boolean
          tickets_off_sale_at: string | null
          tickets_on_sale_at: string | null
          timezone: string
          updated_at: string
          user_id: string
          venue: string
        }
        Insert: {
          absorb_fees?: boolean
          additional_images?: string[]
          address_line1?: string | null
          address_line2?: string | null
          address_visibility?: string
          category?: string | null
          city: string
          contact_email?: string | null
          country: string
          created_at?: string
          description: string
          end_at?: string | null
          event_date: string
          event_type: string
          external_link?: string | null
          external_url?: string | null
          faqs?: Json
          flyer_url: string
          host_email: string
          host_name: string
          id?: string
          location_type?: string
          max_tickets_per_order?: number
          name: string
          online_url?: string | null
          performers?: Json
          plan_at_post?: string
          postal_code?: string | null
          posting_fee_cents?: number
          recurrence?: Json | null
          state?: string | null
          status?: string
          stripe_session_id?: string | null
          tags?: string[]
          ticketing_enabled?: boolean
          tickets_off_sale_at?: string | null
          tickets_on_sale_at?: string | null
          timezone?: string
          updated_at?: string
          user_id: string
          venue: string
        }
        Update: {
          absorb_fees?: boolean
          additional_images?: string[]
          address_line1?: string | null
          address_line2?: string | null
          address_visibility?: string
          category?: string | null
          city?: string
          contact_email?: string | null
          country?: string
          created_at?: string
          description?: string
          end_at?: string | null
          event_date?: string
          event_type?: string
          external_link?: string | null
          external_url?: string | null
          faqs?: Json
          flyer_url?: string
          host_email?: string
          host_name?: string
          id?: string
          location_type?: string
          max_tickets_per_order?: number
          name?: string
          online_url?: string | null
          performers?: Json
          plan_at_post?: string
          postal_code?: string | null
          posting_fee_cents?: number
          recurrence?: Json | null
          state?: string | null
          status?: string
          stripe_session_id?: string | null
          tags?: string[]
          ticketing_enabled?: boolean
          tickets_off_sale_at?: string | null
          tickets_on_sale_at?: string | null
          timezone?: string
          updated_at?: string
          user_id?: string
          venue?: string
        }
        Relationships: []
      }
      featured_artists: {
        Row: {
          artist_name: string
          artist_slug: string | null
          badge_label: string
          city: string | null
          created_at: string
          end_date: string
          genre: string | null
          id: string
          photo_url: string | null
          snippet_id: string | null
          snippet_mp3_url: string | null
          start_date: string
          user_id: string
        }
        Insert: {
          artist_name: string
          artist_slug?: string | null
          badge_label?: string
          city?: string | null
          created_at?: string
          end_date: string
          genre?: string | null
          id?: string
          photo_url?: string | null
          snippet_id?: string | null
          snippet_mp3_url?: string | null
          start_date?: string
          user_id: string
        }
        Update: {
          artist_name?: string
          artist_slug?: string | null
          badge_label?: string
          city?: string | null
          created_at?: string
          end_date?: string
          genre?: string | null
          id?: string
          photo_url?: string | null
          snippet_id?: string | null
          snippet_mp3_url?: string | null
          start_date?: string
          user_id?: string
        }
        Relationships: []
      }
      host_balances: {
        Row: {
          balance_cents: number
          event_id: string
          expected_payout_at: string | null
          fees_collected_cents: number
          gross_sales_cents: number
          id: string
          last_payout_at: string | null
          on_hold_reason: string | null
          paid_out_cents: number
          payout_status: string
          refunds_cents: number
          updated_at: string
          user_id: string
        }
        Insert: {
          balance_cents?: number
          event_id: string
          expected_payout_at?: string | null
          fees_collected_cents?: number
          gross_sales_cents?: number
          id?: string
          last_payout_at?: string | null
          on_hold_reason?: string | null
          paid_out_cents?: number
          payout_status?: string
          refunds_cents?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          balance_cents?: number
          event_id?: string
          expected_payout_at?: string | null
          fees_collected_cents?: number
          gross_sales_cents?: number
          id?: string
          last_payout_at?: string | null
          on_hold_reason?: string | null
          paid_out_cents?: number
          payout_status?: string
          refunds_cents?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      interview_applications: {
        Row: {
          created_at: string
          email: string
          id: string
          instagram: string | null
          message: string
          name: string
          role: string
          status: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          instagram?: string | null
          message: string
          name: string
          role: string
          status?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          instagram?: string | null
          message?: string
          name?: string
          role?: string
          status?: string
        }
        Relationships: []
      }
      interviews: {
        Row: {
          access_level: string
          category: string | null
          created_at: string
          duration: string | null
          guest: string
          id: string
          preview_url: string | null
          published: boolean
          pull_quote: string | null
          role: string | null
          thumbnail_url: string | null
          title: string
          updated_at: string
          video_url: string | null
        }
        Insert: {
          access_level?: string
          category?: string | null
          created_at?: string
          duration?: string | null
          guest: string
          id?: string
          preview_url?: string | null
          published?: boolean
          pull_quote?: string | null
          role?: string | null
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          access_level?: string
          category?: string | null
          created_at?: string
          duration?: string | null
          guest?: string
          id?: string
          preview_url?: string | null
          published?: boolean
          pull_quote?: string | null
          role?: string | null
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          video_url?: string | null
        }
        Relationships: []
      }
      job_postings: {
        Row: {
          budget: string
          category: string
          created_at: string
          description: string
          id: string
          location: string
          poster_email: string
          poster_name: string
          status: string
          stripe_session_id: string | null
          title: string
          urgent: boolean
          user_id: string | null
        }
        Insert: {
          budget: string
          category: string
          created_at?: string
          description: string
          id?: string
          location: string
          poster_email: string
          poster_name: string
          status?: string
          stripe_session_id?: string | null
          title: string
          urgent?: boolean
          user_id?: string | null
        }
        Update: {
          budget?: string
          category?: string
          created_at?: string
          description?: string
          id?: string
          location?: string
          poster_email?: string
          poster_name?: string
          status?: string
          stripe_session_id?: string | null
          title?: string
          urgent?: boolean
          user_id?: string | null
        }
        Relationships: []
      }
      member_plans: {
        Row: {
          free_industry_expiry: string | null
          plan: string
          previous_plan: string | null
          profile_boost_expiry: string | null
          profile_boosted: boolean
          updated_at: string
          user_id: string
          verified: boolean
        }
        Insert: {
          free_industry_expiry?: string | null
          plan?: string
          previous_plan?: string | null
          profile_boost_expiry?: string | null
          profile_boosted?: boolean
          updated_at?: string
          user_id: string
          verified?: boolean
        }
        Update: {
          free_industry_expiry?: string | null
          plan?: string
          previous_plan?: string | null
          profile_boost_expiry?: string | null
          profile_boosted?: boolean
          updated_at?: string
          user_id?: string
          verified?: boolean
        }
        Relationships: []
      }
      newsletter_features: {
        Row: {
          created_at: string
          id: string
          status: string
          stripe_session_id: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          status?: string
          stripe_session_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          status?: string
          stripe_session_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      newsletter_queue: {
        Row: {
          created_at: string
          id: string
          payload: Json
          scheduled_for: string
          sent_at: string | null
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          payload?: Json
          scheduled_for?: string
          sent_at?: string | null
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          payload?: Json
          scheduled_for?: string
          sent_at?: string | null
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      newsletter_subscribers: {
        Row: {
          created_at: string
          email: string
          id: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
        }
        Relationships: []
      }
      organizer_profiles: {
        Row: {
          bio: string | null
          created_at: string
          display_name: string
          id: string
          instagram: string | null
          is_public: boolean
          payout_handle: string | null
          photo_url: string | null
          preferred_payout_method: string | null
          slug: string
          updated_at: string
          user_id: string
          website: string | null
        }
        Insert: {
          bio?: string | null
          created_at?: string
          display_name: string
          id?: string
          instagram?: string | null
          is_public?: boolean
          payout_handle?: string | null
          photo_url?: string | null
          preferred_payout_method?: string | null
          slug: string
          updated_at?: string
          user_id: string
          website?: string | null
        }
        Update: {
          bio?: string | null
          created_at?: string
          display_name?: string
          id?: string
          instagram?: string | null
          is_public?: boolean
          payout_handle?: string | null
          photo_url?: string | null
          preferred_payout_method?: string | null
          slug?: string
          updated_at?: string
          user_id?: string
          website?: string | null
        }
        Relationships: []
      }
      payouts: {
        Row: {
          amount_cents: number
          created_at: string
          event_id: string | null
          id: string
          method: string
          notes: string | null
          paid_at: string
          paid_by: string | null
          reference: string | null
          user_id: string
        }
        Insert: {
          amount_cents: number
          created_at?: string
          event_id?: string | null
          id?: string
          method: string
          notes?: string | null
          paid_at?: string
          paid_by?: string | null
          reference?: string | null
          user_id: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          event_id?: string | null
          id?: string
          method?: string
          notes?: string | null
          paid_at?: string
          paid_by?: string | null
          reference?: string | null
          user_id?: string
        }
        Relationships: []
      }
      poll_votes: {
        Row: {
          created_at: string
          id: string
          option_index: number
          poll_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          option_index: number
          poll_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          option_index?: number
          poll_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "poll_votes_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "polls"
            referencedColumns: ["id"]
          },
        ]
      }
      polls: {
        Row: {
          created_at: string
          id: string
          options: Json
          question: string
          status: string
          week_start: string
        }
        Insert: {
          created_at?: string
          id?: string
          options: Json
          question: string
          status?: string
          week_start: string
        }
        Update: {
          created_at?: string
          id?: string
          options?: Json
          question?: string
          status?: string
          week_start?: string
        }
        Relationships: []
      }
      prize_delivery_log: {
        Row: {
          created_at: string
          details: Json
          error: string | null
          id: string
          milestone: string
          prize: string
          snippet_id: string | null
          status: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          details?: Json
          error?: string | null
          id?: string
          milestone: string
          prize: string
          snippet_id?: string | null
          status: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          details?: Json
          error?: string | null
          id?: string
          milestone?: string
          prize?: string
          snippet_id?: string | null
          status?: string
          user_id?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          age: number | null
          bio: string | null
          created_at: string
          first_name: string
          instagram: string | null
          last_name: string
          location: string | null
          photo_url: string | null
          profile_completed: boolean
          profile_type: string | null
          tags: string[]
          updated_at: string
          user_id: string
        }
        Insert: {
          age?: number | null
          bio?: string | null
          created_at?: string
          first_name?: string
          instagram?: string | null
          last_name?: string
          location?: string | null
          photo_url?: string | null
          profile_completed?: boolean
          profile_type?: string | null
          tags?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          age?: number | null
          bio?: string | null
          created_at?: string
          first_name?: string
          instagram?: string | null
          last_name?: string
          location?: string | null
          photo_url?: string | null
          profile_completed?: boolean
          profile_type?: string | null
          tags?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      purchases: {
        Row: {
          amount: number | null
          consumed: boolean | null
          created_at: string
          currency: string | null
          environment: string
          expires_at: string | null
          id: string
          kind: string
          metadata: Json | null
          price_id: string | null
          status: string
          stripe_customer_id: string | null
          stripe_session_id: string | null
          user_id: string
        }
        Insert: {
          amount?: number | null
          consumed?: boolean | null
          created_at?: string
          currency?: string | null
          environment?: string
          expires_at?: string | null
          id?: string
          kind: string
          metadata?: Json | null
          price_id?: string | null
          status?: string
          stripe_customer_id?: string | null
          stripe_session_id?: string | null
          user_id: string
        }
        Update: {
          amount?: number | null
          consumed?: boolean | null
          created_at?: string
          currency?: string | null
          environment?: string
          expires_at?: string | null
          id?: string
          kind?: string
          metadata?: Json | null
          price_id?: string | null
          status?: string
          stripe_customer_id?: string | null
          stripe_session_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      snippet_campaign_clicks: {
        Row: {
          converted_to_vote: boolean
          created_at: string
          id: string
          snippet_id: string
          visitor_ip: string | null
          visitor_user_id: string | null
        }
        Insert: {
          converted_to_vote?: boolean
          created_at?: string
          id?: string
          snippet_id: string
          visitor_ip?: string | null
          visitor_user_id?: string | null
        }
        Update: {
          converted_to_vote?: boolean
          created_at?: string
          id?: string
          snippet_id?: string
          visitor_ip?: string | null
          visitor_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "snippet_campaign_clicks_snippet_id_fkey"
            columns: ["snippet_id"]
            isOneToOne: false
            referencedRelation: "snippets"
            referencedColumns: ["id"]
          },
        ]
      }
      snippet_plays: {
        Row: {
          created_at: string
          id: string
          listener_ip: string | null
          listener_user_id: string | null
          snippet_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          listener_ip?: string | null
          listener_user_id?: string | null
          snippet_id: string
        }
        Update: {
          created_at?: string
          id?: string
          listener_ip?: string | null
          listener_user_id?: string | null
          snippet_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "snippet_plays_snippet_id_fkey"
            columns: ["snippet_id"]
            isOneToOne: false
            referencedRelation: "snippets"
            referencedColumns: ["id"]
          },
        ]
      }
      snippet_reports: {
        Row: {
          created_at: string
          id: string
          reason: string
          reporter_user_id: string | null
          snippet_id: string
          status: string
        }
        Insert: {
          created_at?: string
          id?: string
          reason: string
          reporter_user_id?: string | null
          snippet_id: string
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          reason?: string
          reporter_user_id?: string | null
          snippet_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "snippet_reports_snippet_id_fkey"
            columns: ["snippet_id"]
            isOneToOne: false
            referencedRelation: "snippets"
            referencedColumns: ["id"]
          },
        ]
      }
      snippet_votes: {
        Row: {
          amount_cents: number
          created_at: string
          id: string
          is_paid: boolean
          snippet_id: string
          vote_date: string
          voter_ip: string | null
          voter_user_id: string
          week_start: string | null
        }
        Insert: {
          amount_cents?: number
          created_at?: string
          id?: string
          is_paid?: boolean
          snippet_id: string
          vote_date?: string
          voter_ip?: string | null
          voter_user_id: string
          week_start?: string | null
        }
        Update: {
          amount_cents?: number
          created_at?: string
          id?: string
          is_paid?: boolean
          snippet_id?: string
          vote_date?: string
          voter_ip?: string | null
          voter_user_id?: string
          week_start?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "snippet_votes_snippet_id_fkey"
            columns: ["snippet_id"]
            isOneToOne: false
            referencedRelation: "snippets"
            referencedColumns: ["id"]
          },
        ]
      }
      snippets: {
        Row: {
          approved_at: string | null
          artist_name: string
          artist_slug: string
          bio_line: string | null
          consecutive_days_in_top3: number
          consecutive_days_outside_top3: number
          created_at: string
          expires_at: string | null
          genre: string
          id: string
          is_top_artist: boolean
          kept_last_check_at: string | null
          kept_warning_sent: boolean
          last_milestone: number
          last_ranked_at: string | null
          location: string | null
          looking_for: string[]
          mood_tags: string[]
          mp3_path: string
          mp3_url: string
          peaked_top3: boolean
          photo_path: string | null
          photo_url: string | null
          play_count: number
          status: string
          survival_score: number
          terms_agreed_at: string
          track_title: string
          updated_at: string
          user_id: string
          vote_count: number
          warning_11_sent: boolean
          warning_13_sent: boolean
        }
        Insert: {
          approved_at?: string | null
          artist_name: string
          artist_slug: string
          bio_line?: string | null
          consecutive_days_in_top3?: number
          consecutive_days_outside_top3?: number
          created_at?: string
          expires_at?: string | null
          genre: string
          id?: string
          is_top_artist?: boolean
          kept_last_check_at?: string | null
          kept_warning_sent?: boolean
          last_milestone?: number
          last_ranked_at?: string | null
          location?: string | null
          looking_for?: string[]
          mood_tags?: string[]
          mp3_path: string
          mp3_url: string
          peaked_top3?: boolean
          photo_path?: string | null
          photo_url?: string | null
          play_count?: number
          status?: string
          survival_score?: number
          terms_agreed_at: string
          track_title: string
          updated_at?: string
          user_id: string
          vote_count?: number
          warning_11_sent?: boolean
          warning_13_sent?: boolean
        }
        Update: {
          approved_at?: string | null
          artist_name?: string
          artist_slug?: string
          bio_line?: string | null
          consecutive_days_in_top3?: number
          consecutive_days_outside_top3?: number
          created_at?: string
          expires_at?: string | null
          genre?: string
          id?: string
          is_top_artist?: boolean
          kept_last_check_at?: string | null
          kept_warning_sent?: boolean
          last_milestone?: number
          last_ranked_at?: string | null
          location?: string | null
          looking_for?: string[]
          mood_tags?: string[]
          mp3_path?: string
          mp3_url?: string
          peaked_top3?: boolean
          photo_path?: string | null
          photo_url?: string | null
          play_count?: number
          status?: string
          survival_score?: number
          terms_agreed_at?: string
          track_title?: string
          updated_at?: string
          user_id?: string
          vote_count?: number
          warning_11_sent?: boolean
          warning_13_sent?: boolean
        }
        Relationships: []
      }
      snippets_archive: {
        Row: {
          approved_at: string | null
          archived_at: string
          artist_name: string | null
          expired_at: string | null
          genre: string | null
          id: string
          location: string | null
          looking_for: string[] | null
          original_snippet_id: string | null
          survival_score: number | null
          total_plays: number | null
          total_votes: number | null
          track_title: string | null
          user_id: string | null
        }
        Insert: {
          approved_at?: string | null
          archived_at?: string
          artist_name?: string | null
          expired_at?: string | null
          genre?: string | null
          id?: string
          location?: string | null
          looking_for?: string[] | null
          original_snippet_id?: string | null
          survival_score?: number | null
          total_plays?: number | null
          total_votes?: number | null
          track_title?: string | null
          user_id?: string | null
        }
        Update: {
          approved_at?: string | null
          archived_at?: string
          artist_name?: string | null
          expired_at?: string | null
          genre?: string | null
          id?: string
          location?: string | null
          looking_for?: string[] | null
          original_snippet_id?: string | null
          survival_score?: number | null
          total_plays?: number | null
          total_votes?: number | null
          track_title?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      submissions: {
        Row: {
          available: boolean
          bio: string | null
          boosted_until: string | null
          created_at: string
          email: string
          id: string
          instagram: string | null
          location: string
          name: string
          plan: string
          profile_type: string
          rating: number | null
          status: string
          tags: string[] | null
          user_id: string | null
          verified: boolean
        }
        Insert: {
          available?: boolean
          bio?: string | null
          boosted_until?: string | null
          created_at?: string
          email: string
          id?: string
          instagram?: string | null
          location: string
          name: string
          plan?: string
          profile_type: string
          rating?: number | null
          status?: string
          tags?: string[] | null
          user_id?: string | null
          verified?: boolean
        }
        Update: {
          available?: boolean
          bio?: string | null
          boosted_until?: string | null
          created_at?: string
          email?: string
          id?: string
          instagram?: string | null
          location?: string
          name?: string
          plan?: string
          profile_type?: string
          rating?: number | null
          status?: string
          tags?: string[] | null
          user_id?: string | null
          verified?: boolean
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean | null
          created_at: string | null
          current_period_end: string | null
          current_period_start: string | null
          environment: string
          id: string
          price_id: string
          product_id: string
          status: string
          stripe_customer_id: string
          stripe_subscription_id: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          cancel_at_period_end?: boolean | null
          created_at?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          environment?: string
          id?: string
          price_id: string
          product_id: string
          status?: string
          stripe_customer_id: string
          stripe_subscription_id: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          cancel_at_period_end?: boolean | null
          created_at?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          environment?: string
          id?: string
          price_id?: string
          product_id?: string
          status?: string
          stripe_customer_id?: string
          stripe_subscription_id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      ticket_orders: {
        Row: {
          buyer_email: string
          buyer_name: string
          buyer_user_id: string | null
          created_at: string
          environment: string
          event_id: string
          fee_cents: number
          fee_rate_bps: number
          flat_fee_cents: number
          host_payout_cents: number
          host_user_id: string
          id: string
          paid_at: string | null
          status: string
          stripe_session_id: string | null
          subtotal_cents: number
          ticket_count: number
          total_cents: number
        }
        Insert: {
          buyer_email: string
          buyer_name: string
          buyer_user_id?: string | null
          created_at?: string
          environment?: string
          event_id: string
          fee_cents: number
          fee_rate_bps: number
          flat_fee_cents?: number
          host_payout_cents: number
          host_user_id: string
          id?: string
          paid_at?: string | null
          status?: string
          stripe_session_id?: string | null
          subtotal_cents: number
          ticket_count: number
          total_cents: number
        }
        Update: {
          buyer_email?: string
          buyer_name?: string
          buyer_user_id?: string | null
          created_at?: string
          environment?: string
          event_id?: string
          fee_cents?: number
          fee_rate_bps?: number
          flat_fee_cents?: number
          host_payout_cents?: number
          host_user_id?: string
          id?: string
          paid_at?: string | null
          status?: string
          stripe_session_id?: string | null
          subtotal_cents?: number
          ticket_count?: number
          total_cents?: number
        }
        Relationships: []
      }
      ticket_refund_requests: {
        Row: {
          buyer_email: string
          created_at: string
          event_id: string
          id: string
          order_id: string
          reason: string
          status: string
          ticket_id: string
          user_id: string | null
        }
        Insert: {
          buyer_email: string
          created_at?: string
          event_id: string
          id?: string
          order_id: string
          reason: string
          status?: string
          ticket_id: string
          user_id?: string | null
        }
        Update: {
          buyer_email?: string
          created_at?: string
          event_id?: string
          id?: string
          order_id?: string
          reason?: string
          status?: string
          ticket_id?: string
          user_id?: string | null
        }
        Relationships: []
      }
      ticket_tiers: {
        Row: {
          active: boolean
          created_at: string
          description: string | null
          event_id: string
          id: string
          name: string
          price_cents: number
          quantity_sold: number
          quantity_total: number
          sort_order: number
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          description?: string | null
          event_id: string
          id?: string
          name: string
          price_cents: number
          quantity_sold?: number
          quantity_total: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string | null
          event_id?: string
          id?: string
          name?: string
          price_cents?: number
          quantity_sold?: number
          quantity_total?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      tickets: {
        Row: {
          checked_in_at: string | null
          checked_in_by: string | null
          created_at: string
          event_id: string
          holder_name: string | null
          host_user_id: string
          id: string
          order_id: string
          qr_token: string
          tier_id: string
        }
        Insert: {
          checked_in_at?: string | null
          checked_in_by?: string | null
          created_at?: string
          event_id: string
          holder_name?: string | null
          host_user_id: string
          id?: string
          order_id: string
          qr_token: string
          tier_id: string
        }
        Update: {
          checked_in_at?: string | null
          checked_in_by?: string | null
          created_at?: string
          event_id?: string
          holder_name?: string | null
          host_user_id?: string
          id?: string
          order_id?: string
          qr_token?: string
          tier_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tickets_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "ticket_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      verification_requests: {
        Row: {
          created_at: string
          description: string
          email: string
          id: string
          instagram: string | null
          name: string
          profile_link: string | null
          status: string
        }
        Insert: {
          created_at?: string
          description: string
          email: string
          id?: string
          instagram?: string | null
          name: string
          profile_link?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          description?: string
          email?: string
          id?: string
          instagram?: string | null
          name?: string
          profile_link?: string | null
          status?: string
        }
        Relationships: []
      }
      vote_abuse_flags: {
        Row: {
          created_at: string
          details: Json
          id: string
          reason: string
          reviewed: boolean
          user_id: string | null
          voter_ip: string | null
          week_start: string
        }
        Insert: {
          created_at?: string
          details?: Json
          id?: string
          reason: string
          reviewed?: boolean
          user_id?: string | null
          voter_ip?: string | null
          week_start: string
        }
        Update: {
          created_at?: string
          details?: Json
          id?: string
          reason?: string
          reviewed?: boolean
          user_id?: string | null
          voter_ip?: string | null
          week_start?: string
        }
        Relationships: []
      }
      vote_wallets: {
        Row: {
          balance: number
          total_spent_cents_alltime: number
          updated_at: string
          user_id: string
        }
        Insert: {
          balance?: number
          total_spent_cents_alltime?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          total_spent_cents_alltime?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      weekly_backings: {
        Row: {
          backer_name: string | null
          created_at: string
          id: string
          snippet_id: string
          user_id: string
          week_start: string
        }
        Insert: {
          backer_name?: string | null
          created_at?: string
          id?: string
          snippet_id: string
          user_id: string
          week_start: string
        }
        Update: {
          backer_name?: string | null
          created_at?: string
          id?: string
          snippet_id?: string
          user_id?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "weekly_backings_snippet_id_fkey"
            columns: ["snippet_id"]
            isOneToOne: false
            referencedRelation: "snippets"
            referencedColumns: ["id"]
          },
        ]
      }
      weekly_challenge_archive: {
        Row: {
          created_at: string
          id: string
          total_paid_vote_revenue_cents: number
          total_votes: number
          week_end: string
          week_start: string
          winner_artist_name: string | null
          winner_artist_slug: string | null
          winner_snippet_id: string | null
          winner_vote_count: number | null
        }
        Insert: {
          created_at?: string
          id?: string
          total_paid_vote_revenue_cents?: number
          total_votes?: number
          week_end: string
          week_start: string
          winner_artist_name?: string | null
          winner_artist_slug?: string | null
          winner_snippet_id?: string | null
          winner_vote_count?: number | null
        }
        Update: {
          created_at?: string
          id?: string
          total_paid_vote_revenue_cents?: number
          total_votes?: number
          week_end?: string
          week_start?: string
          winner_artist_name?: string | null
          winner_artist_slug?: string | null
          winner_snippet_id?: string | null
          winner_vote_count?: number | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      cast_snippet_vote: {
        Args: { p_ip: string; p_snippet_id: string }
        Returns: Json
      }
      claim_academy_interview: {
        Args: { p_email: string; p_name: string }
        Returns: Json
      }
      current_week_start: { Args: never; Returns: string }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      get_active_featured_artist: {
        Args: never
        Returns: {
          artist_name: string
          artist_slug: string
          badge_label: string
          city: string
          end_date: string
          genre: string
          photo_url: string
          snippet_id: string
          snippet_mp3_url: string
          user_id: string
        }[]
      }
      get_my_weekly_picks: {
        Args: never
        Returns: {
          artist_name: string
          genre: string
          snippet_id: string
          track_title: string
          vote_count_for_user: number
        }[]
      }
      get_my_weekly_vote_status: { Args: never; Returns: Json }
      get_snippet_backers: {
        Args: { p_snippet_id: string }
        Returns: {
          backer_name: string
          created_at: string
        }[]
      }
      grant_paid_votes: {
        Args: { p_qty: number; p_user_id: string }
        Returns: Json
      }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      recalc_snippet_score: {
        Args: { p_snippet_id: string }
        Returns: undefined
      }
      record_snippet_play: {
        Args: { p_ip: string; p_snippet_id: string }
        Returns: Json
      }
      set_weekly_backing: {
        Args: { p_name: string; p_snippet_id: string }
        Returns: Json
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
