package com.paradisethebarbeque.app.data

import android.content.Context
import com.paradisethebarbeque.app.BuildConfig
import com.paradisethebarbeque.app.R
import com.paradisethebarbeque.app.model.BuffetPackage
import com.paradisethebarbeque.app.model.DayHours
import com.paradisethebarbeque.app.model.GalleryPhoto
import com.paradisethebarbeque.app.model.MenuCategory
import com.paradisethebarbeque.app.model.MenuItem
import com.paradisethebarbeque.app.model.OfferItem
import com.paradisethebarbeque.app.model.ReviewHighlight
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

/**
 * Offline-first restaurant repository:
 * 1. Loads bundled shared/restaurant_data.json immediately on startup.
 * 2. Overlays any previously cached remote JSON from SharedPreferences.
 * 3. Silently refreshes from BuildConfig.REMOTE_DATA_URL (e.g. Cloudflare Pages
 *    or Google Sheets CMS) in the background and notifies Compose via dataVersion.
 */
object RestaurantData {
    private const val CACHE_PREFS = "paradise_bbq_live_cache"
    private const val KEY_LIVE_JSON = "live_restaurant_json_v1"

    var NAME: String = "Paradise - The Barbeque"
        private set
    var SHORT_BRAND_LEFT: String = "PARADISE"
        private set
    var SHORT_BRAND_RIGHT: String = "THE BARBEQUE"
        private set
    var PHONE_DISPLAY: String = "+91 92979 99905"
        private set
    var PHONE_RAW: String = "+919297999905"
        private set
    var WHATSAPP_NUMBER: String = "919297999905"
        private set
    var WEBSITE_URL: String = "https://paradisebbq.akstest.win/"
        private set
    var GOOGLE_MAPS_URL: String =
        "https://www.google.com/maps/place/Paradise+-+The+Barbeque/@25.5995836,85.1477401,17z/data=!3m1!4b1!4m6!3m5!1s0x39ed59494cbcd675:0xd202a1039be391c8!8m2!3d25.5995836!4d85.1477401!16s%2Fg%2F11xt5msvl4"
        private set
    var GOOGLE_RESERVE_URL: String =
        "https://www.google.com/maps/reserve/v/dine/c/ic64QTvliXs?source=pa&opi=89978449&hl=en-AU"
        private set
    var GOOGLE_REVIEWS_URL: String =
        "https://www.google.com/maps/place/Paradise+-+The+Barbeque/@25.5995836,85.1477401,17z/data=!4m8!3m7!1s0x39ed59494cbcd675:0xd202a1039be391c8!8m2!3d25.5995836!4d85.1477401!9m1!1b1!16s%2Fg%2F11xt5msvl4"
        private set
    var INSTAGRAM_URL: String = "https://www.instagram.com/paradisebarbeque/"
        private set
    var FACEBOOK_URL: String = "https://www.facebook.com/p/Paradise-The-Barbeque-61580145231130/"
        private set
    var ZOMATO_URL: String = "https://www.zomato.com/patna/paradise-the-barbeque-kankarbagh"
        private set
    var EAZYDINER_URL: String =
        "https://www.eazydiner.com/patna/paradise-the-barbeque-kankarbagh-patna-708908"
        private set
    var ADDRESS: String =
        "4th Floor, Maheshwari Complex, near Shalimar Sweets, Kankarbagh Colony More, Kankarbagh, Mithapur, Patna, Bihar 800020"
        private set
    var SHORT_ADDRESS: String =
        "4th Floor, Maheshwari Complex, Kankarbagh Colony More, Patna 800020"
        private set
    var MAP_QUERY: String =
        "Paradise - The Barbeque, 4th Floor, Maheshwari Complex, Kankarbagh Colony More, Patna 800020"
        private set
    var RATING: String = "4.7"
        private set
    var REVIEW_COUNT: String = "867"
        private set
    var COST_FOR_TWO: String = "₹1,200 – ₹1,500"
        private set
    var SERVICE_OPTIONS: String = "All you can eat · Happy-hour food · Fireplace"
        private set
    var DAILY_HOURS: String = "10:00 AM – 11:30 PM"
        private set

    var weeklyHours: List<DayHours> = emptyList()
        private set
    var buffetPackages: List<BuffetPackage> = emptyList()
        private set
    var signatureDishes: List<MenuItem> = emptyList()
        private set
    var fullMenu: List<MenuItem> = emptyList()
        private set
    var galleryPhotos: List<GalleryPhoto> = emptyList()
        private set
    var reviewHighlights: List<ReviewHighlight> = emptyList()
        private set
    var offers: List<OfferItem> = emptyList()
        private set
    var timeSlots: List<String> = emptyList()
        private set
    var guestOptions: List<String> = emptyList()
        private set
    var occasionOptions: List<String> = emptyList()
        private set
    var buffetPreferences: List<String> = emptyList()
        private set

    private val _dataVersion = MutableStateFlow(0)
    val dataVersion: StateFlow<Int> = _dataVersion.asStateFlow()

    @Volatile
    private var loaded = false

    fun ensureLoaded(context: Context) {
        if (loaded) return
        synchronized(this) {
            if (loaded) return
            val bundledText =
                context.assets.open("restaurant_data.json").bufferedReader().use { it.readText() }
            parseFromJson(JSONObject(bundledText))

            // Overlay cached remote JSON if available so updates survive offline restarts.
            val cachedText = context
                .getSharedPreferences(CACHE_PREFS, Context.MODE_PRIVATE)
                .getString(KEY_LIVE_JSON, null)
            if (!cachedText.isNullOrBlank()) {
                runCatching { parseFromJson(JSONObject(cachedText)) }
            }

            loaded = true
            _dataVersion.value += 1
        }
    }

    suspend fun refreshFromRemote(
        context: Context,
        remoteUrl: String = BuildConfig.REMOTE_DATA_URL
    ): Boolean = withContext(Dispatchers.IO) {
        if (remoteUrl.isBlank()) return@withContext false
        runCatching {
            val connection = (URL(remoteUrl).openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                connectTimeout = 6000
                readTimeout = 6000
                instanceFollowRedirects = true
                setRequestProperty("Accept", "application/json")
                setRequestProperty("Cache-Control", "no-cache")
            }
            try {
                if (connection.responseCode !in 200..299) return@withContext false
                val payloadText = connection.inputStream.bufferedReader().use { it.readText() }
                val root = JSONObject(payloadText)
                if (!root.has("restaurant")) return@withContext false

                synchronized(this@RestaurantData) {
                    parseFromJson(root)
                    context
                        .getSharedPreferences(CACHE_PREFS, Context.MODE_PRIVATE)
                        .edit()
                        .putString(KEY_LIVE_JSON, payloadText)
                        .apply()
                    _dataVersion.value += 1
                }
                true
            } finally {
                connection.disconnect()
            }
        }.getOrDefault(false)
    }

    private fun parseFromJson(root: JSONObject) {
        root.optJSONObject("restaurant")?.let { info ->
            NAME = info.optNonBlank("name", NAME)
            SHORT_BRAND_LEFT = info.optNonBlank("shortBrandLeft", SHORT_BRAND_LEFT)
            SHORT_BRAND_RIGHT = info.optNonBlank("shortBrandRight", SHORT_BRAND_RIGHT)
            PHONE_DISPLAY = info.optNonBlank("phoneDisplay", PHONE_DISPLAY)
            PHONE_RAW = info.optNonBlank("phoneRaw", PHONE_RAW)
            WHATSAPP_NUMBER = info.optNonBlank("whatsappNumber", WHATSAPP_NUMBER)
            val rawWebsite = info.optNonBlank("websiteUrl", WEBSITE_URL)
            if (!rawWebsite.matches(Regex("^https?://(www\\.)?paradisethebarbeque\\.com/?$", RegexOption.IGNORE_CASE))) {
                WEBSITE_URL = rawWebsite
            }
            GOOGLE_MAPS_URL = info.optNonBlank("googleMapsUrl", GOOGLE_MAPS_URL)
            GOOGLE_RESERVE_URL = info.optNonBlank("googleReserveUrl", GOOGLE_RESERVE_URL)
            val rawReviews = info.optNonBlank("googleReviewsUrl", GOOGLE_REVIEWS_URL)
            if (!rawReviews.contains("google.com/search?q=", ignoreCase = true)) {
                GOOGLE_REVIEWS_URL = rawReviews
            }
            INSTAGRAM_URL = info.optNonBlank("instagramUrl", INSTAGRAM_URL)
            FACEBOOK_URL = info.optNonBlank("facebookUrl", FACEBOOK_URL)
            ZOMATO_URL = info.optNonBlank("zomatoUrl", ZOMATO_URL)
            EAZYDINER_URL = info.optNonBlank("eazyDinerUrl", EAZYDINER_URL)
            ADDRESS = info.optNonBlank("address", ADDRESS)
            SHORT_ADDRESS = info.optNonBlank("shortAddress", SHORT_ADDRESS)
            MAP_QUERY = info.optNonBlank("mapQuery", MAP_QUERY)
            RATING = info.optNonBlank("rating", RATING)
            REVIEW_COUNT = info.optNonBlank("reviewCount", REVIEW_COUNT)
            COST_FOR_TWO = info.optNonBlank("costForTwo", COST_FOR_TWO)
            SERVICE_OPTIONS = info.optNonBlank("serviceOptions", SERVICE_OPTIONS)
            DAILY_HOURS = info.optNonBlank("dailyHours", DAILY_HOURS)
        }

        root.optNonEmptyArray("weeklyHours")?.let { arr ->
            weeklyHours = arr.mapObjects { obj ->
                DayHours(
                    dayOfWeekCalendar = obj.getInt("dayOfWeek"),
                    dayName = obj.getString("dayName"),
                    hours = obj.getString("hours")
                )
            }
        }

        root.optNonEmptyArray("buffetPackages")?.let { arr ->
            buffetPackages = arr.mapObjects { obj ->
                BuffetPackage(
                    id = obj.getString("id"),
                    tag = obj.getString("tag"),
                    title = obj.getString("title"),
                    priceRange = obj.getString("priceRange"),
                    isVeg = obj.getBoolean("isVeg"),
                    highlights = obj.getJSONArray("highlights").toStringList()
                )
            }
        }

        root.optNonEmptyArray("signatureDishes")?.let { arr ->
            signatureDishes = arr.mapObjects { parseMenuItem(it) }
        }

        root.optNonEmptyArray("fullMenu")?.let { arr ->
            fullMenu = arr.mapObjects { parseMenuItem(it) }
        }

        root.optNonEmptyArray("galleryPhotos")?.let { arr ->
            galleryPhotos = arr.mapObjects { obj ->
                GalleryPhoto(
                    id = obj.getString("id"),
                    caption = obj.getString("caption"),
                    subtitle = obj.getString("subtitle"),
                    imageRes = resolveDrawable(obj.getString("imageKey")) ?: R.drawable.dining_interior
                )
            }
        }

        root.optNonEmptyArray("reviewHighlights")?.let { arr ->
            reviewHighlights = arr.mapObjects { obj ->
                ReviewHighlight(
                    title = obj.getString("title"),
                    body = obj.getString("body")
                )
            }
        }

        root.optNonEmptyArray("offers")?.let { arr ->
            offers = arr.mapObjects { obj ->
                OfferItem(
                    id = obj.getString("id"),
                    badge = obj.getString("badge"),
                    title = obj.getString("title"),
                    description = obj.getString("description"),
                    validity = obj.getString("validity")
                )
            }
        }

        root.optJSONObject("bookingOptions")?.let { booking ->
            booking.optNonEmptyArray("timeSlots")?.let { timeSlots = it.toStringList() }
            booking.optNonEmptyArray("guestOptions")?.let { guestOptions = it.toStringList() }
            booking.optNonEmptyArray("occasionOptions")?.let { occasionOptions = it.toStringList() }
            booking.optNonEmptyArray("buffetPreferences")?.let { buffetPreferences = it.toStringList() }
        }
    }

    private fun parseMenuItem(obj: JSONObject): MenuItem = MenuItem(
        id = obj.getString("id"),
        name = obj.getString("name"),
        description = obj.getString("description"),
        category = runCatching { MenuCategory.valueOf(obj.getString("category")) }
            .getOrDefault(MenuCategory.STARTERS),
        isVeg = obj.optBoolean("isVeg", true),
        priceInr = obj.optInt("priceInr", 0),
        includedInBuffet = obj.optBoolean("includedInBuffet", true),
        badge = obj.optString("badge").takeIf { it.isNotBlank() },
        imageRes = obj.optString("imageKey").takeIf { it.isNotBlank() }?.let { resolveDrawable(it) }
    )

    private fun resolveDrawable(key: String): Int? = when (key) {
        "hero_grill" -> R.drawable.hero_grill
        "dining_interior" -> R.drawable.dining_interior
        "paneer_tikka" -> R.drawable.paneer_tikka
        "mutton_seekh" -> R.drawable.mutton_seekh
        "fish_bbq" -> R.drawable.fish_bbq
        "dum_biryani" -> R.drawable.dum_biryani
        "dessert_counter" -> R.drawable.dessert_counter
        else -> null
    }

    private fun JSONObject.optNonBlank(key: String, fallback: String): String =
        optString(key).takeIf { it.isNotBlank() } ?: fallback

    private fun JSONObject.optNonEmptyArray(key: String): JSONArray? =
        optJSONArray(key)?.takeIf { it.length() > 0 }

    private fun <T> JSONArray.mapObjects(transform: (JSONObject) -> T): List<T> =
        (0 until length()).map { transform(getJSONObject(it)) }

    private fun JSONArray.toStringList(): List<String> =
        (0 until length()).map { getString(it) }
}
