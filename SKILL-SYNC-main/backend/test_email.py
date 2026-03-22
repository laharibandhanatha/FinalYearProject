import smtplib, ssl

user = 'bandhsrkr@gmail.com'
pwd = 'xnatbpvzksnoaidu'

try:
    ctx = ssl.create_default_context()
    with smtplib.SMTP_SSL('smtp.gmail.com', 465, context=ctx) as server:
        server.login(user, pwd)
        print("SUCCESS!")
except Exception as e:
    print(f"FAILED: {e}")