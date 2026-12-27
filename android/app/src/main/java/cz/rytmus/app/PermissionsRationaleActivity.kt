package cz.rytmus.app

import android.graphics.Color
import android.os.Bundle
import android.view.Gravity
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity

class PermissionsRationaleActivity : AppCompatActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val pad = (24 * resources.displayMetrics.density).toInt()
        val container = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(pad, pad * 2, pad, pad)
            setBackgroundColor(Color.parseColor("#F6F5F0"))
            gravity = Gravity.TOP
        }

        val title = TextView(this).apply {
            text = "Rytmus & Health Connect"
            textSize = 22f
            setTextColor(Color.parseColor("#1A201D"))
            setPadding(0, 0, 0, pad / 2)
        }

        val body = TextView(this).apply {
            text = "Rytmus čte z Android Health Connect pouze:\n\n" +
                "• denní počet kroků,\n" +
                "• tělesnou hmotnost,\n" +
                "• délku spánku,\n" +
                "• zapsané tréninky a sporty (běh, posilovna, hokej, volejbal…).\n\n" +
                "Data zůstávají výhradně v tomto telefonu pro tvoje přehledy a trendy. Nikam se neprodávají ani neodesílají bez tvého vědomí."
            textSize = 15f
            setLineSpacing(6f, 1.1f)
            setTextColor(Color.parseColor("#44504A"))
            setPadding(0, 0, 0, pad)
        }

        val closeBtn = Button(this).apply {
            text = "Rozumím"
            setBackgroundColor(Color.parseColor("#246446"))
            setTextColor(Color.WHITE)
            setOnClickListener { finish() }
        }

        container.addView(title)
        container.addView(body)
        container.addView(closeBtn)
        setContentView(container)
    }
}
