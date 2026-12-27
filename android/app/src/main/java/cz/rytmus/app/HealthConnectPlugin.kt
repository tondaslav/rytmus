package cz.rytmus.app

import android.content.Intent
import android.net.Uri
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.SleepSessionRecord
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.records.WeightRecord
import androidx.health.connect.client.request.AggregateGroupByPeriodRequest
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import androidx.lifecycle.lifecycleScope
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import kotlinx.coroutines.launch
import java.time.Duration
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.Period
import java.time.ZoneId
import kotlin.math.max
import kotlin.math.roundToInt

@CapacitorPlugin(name = "HealthConnect")
class HealthConnectPlugin : Plugin() {

    private val providerPackageName = "com.google.android.apps.healthdata"

    private val requiredPermissions: Set<String> = setOf(
        HealthPermission.getReadPermission(StepsRecord::class),
        HealthPermission.getReadPermission(WeightRecord::class),
        HealthPermission.getReadPermission(SleepSessionRecord::class),
        HealthPermission.getReadPermission(ExerciseSessionRecord::class),
    )

    private fun getSdkStatus(): Int {
        return try {
            HealthConnectClient.getSdkStatus(context, providerPackageName)
        } catch (_: Exception) {
            HealthConnectClient.SDK_UNAVAILABLE
        }
    }

    private fun getClient(): HealthConnectClient? {
        return if (getSdkStatus() == HealthConnectClient.SDK_AVAILABLE) {
            HealthConnectClient.getOrCreate(context)
        } else {
            null
        }
    }

    @PluginMethod
    fun checkAvailability(call: PluginCall) {
        val sdkStatus = getSdkStatus()
        val ret = JSObject()
        when (sdkStatus) {
            HealthConnectClient.SDK_AVAILABLE -> {
                ret.put("available", true)
                ret.put("status", "available")
            }
            HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED -> {
                ret.put("available", false)
                ret.put("status", "update_required")
            }
            else -> {
                ret.put("available", false)
                ret.put("status", "unavailable")
            }
        }
        call.resolve(ret)
    }

    @PluginMethod
    fun checkHealthPermissions(call: PluginCall) {
        val client = getClient()
        if (client == null) {
            val ret = JSObject()
            ret.put("granted", false)
            ret.put("allGranted", false)
            ret.put("grantedCount", 0)
            ret.put("requiredCount", requiredPermissions.size)
            call.resolve(ret)
            return
        }

        activity.lifecycleScope.launch {
            try {
                val granted = client.permissionController.getGrantedPermissions()
                val matched = requiredPermissions.intersect(granted)
                val ret = JSObject()
                ret.put("granted", matched.isNotEmpty())
                ret.put("allGranted", matched.size == requiredPermissions.size)
                ret.put("grantedCount", matched.size)
                ret.put("requiredCount", requiredPermissions.size)
                call.resolve(ret)
            } catch (e: Exception) {
                call.reject("Chyba kontroly oprávnění Health Connect: ${e.message}", e)
            }
        }
    }

    @PluginMethod
    fun requestHealthPermissions(call: PluginCall) {
        val mainActivity = activity as? MainActivity
        if (mainActivity == null) {
            call.reject("Hlavní aktivita není dostupná.")
            return
        }
        if (getClient() == null) {
            call.reject("Health Connect není v tomto telefonu dostupný.")
            return
        }

        mainActivity.onHealthPermissionsResult = { granted ->
            val matched = requiredPermissions.intersect(granted)
            val ret = JSObject()
            ret.put("granted", matched.isNotEmpty())
            ret.put("allGranted", matched.size == requiredPermissions.size)
            ret.put("grantedCount", matched.size)
            ret.put("requiredCount", requiredPermissions.size)
            call.resolve(ret)
            mainActivity.onHealthPermissionsResult = null
        }

        mainActivity.runOnUiThread {
            try {
                mainActivity.healthPermissionLauncher.launch(requiredPermissions)
            } catch (e: Exception) {
                mainActivity.onHealthPermissionsResult = null
                call.reject("Nepodařilo se otevřít oprávnění Health Connect: ${e.message}", e)
            }
        }
    }

    @PluginMethod
    fun openHealthConnectSettings(call: PluginCall) {
        try {
            val intent = Intent(HealthConnectClient.ACTION_HEALTH_CONNECT_SETTINGS)
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            context.startActivity(intent)
            call.resolve()
        } catch (_: Exception) {
            try {
                val market = Intent(
                    Intent.ACTION_VIEW,
                    Uri.parse("market://details?id=$providerPackageName")
                ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                context.startActivity(market)
                call.resolve()
            } catch (e: Exception) {
                call.reject("Nepodařilo se otevřít nastavení Health Connect: ${e.message}", e)
            }
        }
    }

    private data class MappedExercise(
        val type: String,
        val title: String,
        val sportName: String? = null,
        val kcalPerMin: Double = 7.5,
    )

    private fun mapExerciseType(exerciseType: Int, fallbackTitle: String?): MappedExercise {
        return when (exerciseType) {
            ExerciseSessionRecord.EXERCISE_TYPE_RUNNING,
            ExerciseSessionRecord.EXERCISE_TYPE_RUNNING_TREADMILL ->
                MappedExercise("cardio", "Běh", null, 9.5)
            ExerciseSessionRecord.EXERCISE_TYPE_BIKING,
            ExerciseSessionRecord.EXERCISE_TYPE_BIKING_STATIONARY ->
                MappedExercise("cardio", "Kolo", null, 7.5)
            ExerciseSessionRecord.EXERCISE_TYPE_WALKING ->
                MappedExercise("cardio", "Chůze svižná", null, 4.2)
            ExerciseSessionRecord.EXERCISE_TYPE_HIKING ->
                MappedExercise("cardio", "Turistika", null, 5.8)
            ExerciseSessionRecord.EXERCISE_TYPE_ROWING,
            ExerciseSessionRecord.EXERCISE_TYPE_ROWING_MACHINE ->
                MappedExercise("cardio", "Veslovací trenažér", null, 8.2)
            ExerciseSessionRecord.EXERCISE_TYPE_STRENGTH_TRAINING,
            ExerciseSessionRecord.EXERCISE_TYPE_WEIGHTLIFTING ->
                MappedExercise("strength", "Posilovna", null, 5.5)
            ExerciseSessionRecord.EXERCISE_TYPE_CALISTHENICS,
            ExerciseSessionRecord.EXERCISE_TYPE_YOGA,
            ExerciseSessionRecord.EXERCISE_TYPE_STRETCHING,
            ExerciseSessionRecord.EXERCISE_TYPE_PILATES ->
                MappedExercise("mobility", "Mobilita & Doma", null, 3.6)
            ExerciseSessionRecord.EXERCISE_TYPE_ICE_HOCKEY ->
                MappedExercise("sport", "Hokej", "Hokej", 10.2)
            ExerciseSessionRecord.EXERCISE_TYPE_VOLLEYBALL ->
                MappedExercise("sport", "Volejbal", "Volejbal", 7.2)
            ExerciseSessionRecord.EXERCISE_TYPE_SOCCER,
            ExerciseSessionRecord.EXERCISE_TYPE_FOOTBALL_AMERICAN,
            ExerciseSessionRecord.EXERCISE_TYPE_FOOTBALL_AUSTRALIAN ->
                MappedExercise("sport", "Fotbal", "Fotbal", 8.8)
            ExerciseSessionRecord.EXERCISE_TYPE_SWIMMING_POOL,
            ExerciseSessionRecord.EXERCISE_TYPE_SWIMMING_OPEN_WATER ->
                MappedExercise("sport", "Plavání", "Plavání", 8.0)
            ExerciseSessionRecord.EXERCISE_TYPE_TENNIS ->
                MappedExercise("sport", "Tenis", "Tenis", 7.8)
            ExerciseSessionRecord.EXERCISE_TYPE_BADMINTON ->
                MappedExercise("sport", "Badminton", "Badminton", 7.0)
            ExerciseSessionRecord.EXERCISE_TYPE_SQUASH,
            ExerciseSessionRecord.EXERCISE_TYPE_RACQUETBALL ->
                MappedExercise("sport", "Squash", "Squash", 9.6)
            ExerciseSessionRecord.EXERCISE_TYPE_BASKETBALL ->
                MappedExercise("sport", "Basketbal", "Basketbal", 8.6)
            else -> {
                val label = fallbackTitle?.takeIf { it.isNotBlank() } ?: "Sport"
                val lower = label.lowercase()
                if (lower.contains("hokej") || lower.contains("hockey")) {
                    MappedExercise("sport", "Hokej", "Hokej", 10.2)
                } else {
                    MappedExercise("sport", label, label, 7.2)
                }
            }
        }
    }

    @PluginMethod
    fun syncRecentData(call: PluginCall) {
        val client = getClient()
        if (client == null) {
            call.reject("Health Connect není v tomto telefonu dostupný.")
            return
        }

        val days = (call.getInt("days", 14) ?: 14).coerceIn(1, 30)
        val zone = ZoneId.systemDefault()
        val today = LocalDate.now(zone)
        val startDate = today.minusDays((days - 1).toLong())
        val startLocalDateTime = startDate.atStartOfDay()
        val endLocalDateTime = today.plusDays(1).atStartOfDay()
        val startInstant = startLocalDateTime.atZone(zone).toInstant()
        val endInstant = Instant.now()

        activity.lifecycleScope.launch {
            val warnings = mutableListOf<String>()
            val dayData = mutableMapOf<String, JSObject>()

            fun getOrCreateDay(dateStr: String): JSObject {
                return dayData.getOrPut(dateStr) {
                    JSObject().apply { put("date", dateStr) }
                }
            }

            // 1. Steps (aggregated by local calendar day to avoid duplicate phone/watch counts)
            try {
                val stepsRequest = AggregateGroupByPeriodRequest(
                    metrics = setOf(StepsRecord.COUNT_TOTAL),
                    timeRangeFilter = TimeRangeFilter.between(startLocalDateTime, endLocalDateTime),
                    timeRangeSlicer = Period.ofDays(1)
                )
                val buckets = client.aggregateGroupByPeriod(stepsRequest)
                for (bucket in buckets) {
                    val total = bucket.result[StepsRecord.COUNT_TOTAL]
                    if (total != null && total > 0L) {
                        val dateStr = bucket.startTime.toLocalDate().toString()
                        getOrCreateDay(dateStr).put("steps", total.toInt())
                    }
                }
            } catch (e: Exception) {
                warnings.add("Kroky se nepodařilo načíst: ${e.message ?: "chybí oprávnění"}")
            }

            // 2. Weight (latest measurement per day)
            try {
                val weightRes = client.readRecords(
                    ReadRecordsRequest(
                        recordType = WeightRecord::class,
                        timeRangeFilter = TimeRangeFilter.between(startInstant, endInstant)
                    )
                )
                val latestPerDay = mutableMapOf<String, Pair<Instant, Double>>()
                for (rec in weightRes.records) {
                    val dateStr = rec.time.atZone(zone).toLocalDate().toString()
                    val kg = rec.weight.inKilograms
                    if (kg in 30.0..250.0) {
                        val existing = latestPerDay[dateStr]
                        if (existing == null || rec.time.isAfter(existing.first)) {
                            latestPerDay[dateStr] = rec.time to ((kg * 10.0).roundToInt() / 10.0)
                        }
                    }
                }
                for ((dateStr, pair) in latestPerDay) {
                    getOrCreateDay(dateStr).put("weightKg", pair.second)
                }
            } catch (e: Exception) {
                warnings.add("Váhu se nepodařilo načíst: ${e.message ?: "chybí oprávnění"}")
            }

            // 3. Sleep sessions (sum duration grouped by wake-up local date)
            try {
                val sleepStart = startInstant.minus(Duration.ofHours(14))
                val sleepRes = client.readRecords(
                    ReadRecordsRequest(
                        recordType = SleepSessionRecord::class,
                        timeRangeFilter = TimeRangeFilter.between(sleepStart, endInstant)
                    )
                )
                val sleepMinsByDay = mutableMapOf<String, Long>()
                for (rec in sleepRes.records) {
                    val wakeDate = rec.endTime.atZone(zone).toLocalDate()
                    if (wakeDate.isBefore(startDate)) continue
                    val mins = Duration.between(rec.startTime, rec.endTime).toMinutes()
                    if (mins in 15..960) {
                        val key = wakeDate.toString()
                        sleepMinsByDay[key] = (sleepMinsByDay[key] ?: 0L) + mins
                    }
                }
                for ((dateStr, totalMins) in sleepMinsByDay) {
                    val hours = ((totalMins / 60.0) * 10.0).roundToInt() / 10.0
                    if (hours in 0.5..16.0) {
                        getOrCreateDay(dateStr).put("sleepHours", hours)
                    }
                }
            } catch (e: Exception) {
                warnings.add("Spánek se nepodařilo načíst: ${e.message ?: "chybí oprávnění"}")
            }

            // 4. Exercise / Sport sessions
            val workoutsArray = JSArray()
            try {
                val exRes = client.readRecords(
                    ReadRecordsRequest(
                        recordType = ExerciseSessionRecord::class,
                        timeRangeFilter = TimeRangeFilter.between(startInstant, endInstant)
                    )
                )
                for (rec in exRes.records) {
                    val durationMin = max(5L, Duration.between(rec.startTime, rec.endTime).toMinutes()).toInt()
                    val dateStr = rec.startTime.atZone(zone).toLocalDate().toString()
                    val mapped = mapExerciseType(rec.exerciseType, rec.title)
                    val title = if (!rec.title.isNullOrBlank()) rec.title!!.take(60) else mapped.title
                    val intensity = if (durationMin >= 75) 4 else 3
                    val estKcal = (durationMin * mapped.kcalPerMin).roundToInt()

                    val obj = JSObject().apply {
                        put("date", dateStr)
                        put("type", mapped.type)
                        put("title", title)
                        if (mapped.sportName != null) put("sportName", mapped.sportName)
                        put("durationMin", durationMin)
                        put("intensity", intensity)
                        put("estimatedKcal", estKcal)
                        if (!rec.notes.isNullOrBlank()) put("notes", rec.notes!!.take(200))
                    }
                    workoutsArray.put(obj)
                }
            } catch (e: Exception) {
                warnings.add("Aktivity se nepodařilo načíst: ${e.message ?: "chybí oprávnění"}")
            }

            val dayPatchesArray = JSArray()
            for (key in dayData.keys.sorted()) {
                dayPatchesArray.put(dayData[key]!!)
            }

            val warningsArray = JSArray()
            for (w in warnings) {
                warningsArray.put(w)
            }

            val result = JSObject().apply {
                put("dayPatches", dayPatchesArray)
                put("workouts", workoutsArray)
                put("warnings", warningsArray)
                put("syncedAt", Instant.now().toString())
            }
            call.resolve(result)
        }
    }
}
